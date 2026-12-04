import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
  AutoMovieEngineMotionSampling,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannel,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanReachTrajectoryArm } from "../../internal/reach-placement/prepareHumanReachTrajectoryArm";
import {
  prepareHumanTrunkPoseHingeWithin,
} from "../../internal/trunk-pose/prepareHumanTrunkPoseHingeWithin";
import { prepareHumanTrunkPoseLean } from "../../internal/trunk-pose/prepareHumanTrunkPoseLean";
import { joinHumanParts } from "../../internal/part-composition/joinHumanParts";
import { prepareHumanPart } from "../../internal/action-preparation/prepareHumanPart";
import { prepareHandReach } from "../../everyday/internal/prepareHandReach";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanPosture } from "../../posture/AutoMovieMotionHumanPosture";
import { HUMAN_MATERIAL_CONTACT_NORMAL } from "../../internal/material-contact/geometry/HUMAN_MATERIAL_CONTACT_NORMAL";
import { HUMAN_ARM_CLEARANCE_DIGITS } from "../../internal/arm-clearance/HumanArmClearance";
import { HumanHand } from "../../posture/internal/HumanHand";
import { prepareHumanCollidersPlaced } from "../../internal/collider-placement/prepareHumanCollidersPlaced";
import { prepareHumanMaterialContactBody } from "../../internal/material-contact/geometry/prepareHumanMaterialContactBody";
import { prepareHumanMaterialContactPoint } from "../../internal/material-contact/geometry/prepareHumanMaterialContactPoint";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { AutoMovieMotionHumanAuthoring } from "../AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanDefaults } from "../AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanFrame } from "../AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanHandFrame } from "../AutoMovieMotionHumanHandFrame";
import { AutoMovieMotionHumanReach } from "../AutoMovieMotionHumanReach";
import type { admitBasePhaseSupport } from "./admitBasePhaseSupport";
import { prepareHumanBeneath } from "../../internal/reference-frames/prepareHumanBeneath";
import { prepareReadHumanStance } from "../../internal/foot-support/prepareReadHumanStance";
import { readHumanFrameProp } from "../../internal/reference-frames/readHumanFrameProp";

const LEGS = [
  "leftLowerLeg",
  "rightLowerLeg",
  "leftFoot",
  "rightFoot",
] as const;
const ATTITUDE: number = (AutoMovieEngineFilmTolerance.SITE_ATTITUDE * Math.PI) / 180;
const UP: IAutoMovieVector3 = HUMAN_MATERIAL_CONTACT_NORMAL;
const DOWN: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };

/**
 * Land one palm from the stationary two-knee stance.
 *
 * Stage the fixed world support and the hip hinge before fitting the arm.
 * The arm solver follows the posed-chain, world-goal ordering of ozz-animation
 * (MIT), 744eb9d99f606eda849acb0b1204f7a3dc20bca1,
 * samples/two_bone_ik/sample_two_bone_ik.cc. No upstream code is copied.
 */
export function prepareBaseKneelPalm<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IKneelDown<Instant>,
  pad: IAutoMovieMotionHumanBase.IKneelDownPalm<Instant>,
  rested: number,
  supports: ReturnType<typeof admitBasePhaseSupport>,
): (descent: IAutoMovieMotionHumanPreparedPart) => IAutoMovieMotionHumanPreparedPart {
  const { body } = context;
  const { phases } = props;
  const { side } = pad;
  const arrival: number = phases.time(pad.arrival);
  const end: number = phases.end;
  if (!(rested < arrival && arrival < end))
    throw refusal("parameter", "palm.arrival", arrival,
      "the palm needs an approach after the second knee and time to bear",
      "put palm.arrival after times.settled and before the end of the phases");
  if (props.knees !== "both" || context.carrier !== undefined ||
      supports.left.kind !== "ground" || supports.right.kind !== "ground" ||
      (supports.left.height ?? 0) !== (supports.right.height ?? 0))
    throw refusal("affordance", "hands", props.knees,
      "a floor palm needs two landed knees and feet on one stationary ground plane",
      "use both knees on stationary level ground");
  const height: number = supports.left.height ?? 0;
  const prop = readHumanFrameProp(context, pad.prop);
  if (context.entry.holds[side] !== undefined ||
      prop?.prop.fixed !== true || prop.restsThrough?.(context.offset + end) !== true)
    throw refusal("affordance", "palm", pad,
      "the palm needs a free hand and a fixture proven stationary through the hold",
      "free the hand and name a fixed floor fixture");
  const face: IAutoMovieMotionHumanFrame.IFace | null =
    AutoMovieMotionHumanFrame.prepareFace(context, pad)(arrival);
  if (face === null || AutoMovieEngineMath.prepareConvexHull2D()(face.outline).length < 3)
    throw refusal("affordance", "palm.site", pad.site,
      "the palm site has no finite receiving face",
      "give the surface a finite outline or positive width and depth");
  const normal: IAutoMovieVector3 =
    AutoMovieEngineQuaternion.rotateVector(face.frame.rotation, UP);
  if (normal.y < Math.cos(ATTITUDE) ||
      Math.abs(face.frame.position.y - height) > AutoMovieEngineFilmTolerance.RIGID ||
      face.outline.some((point): boolean => Math.abs(
        face.frame.position.y +
        AutoMovieEngineQuaternion.rotateVectorY(face.frame.rotation, point) - height,
      ) > AutoMovieEngineFilmTolerance.RIGID))
    throw refusal("affordance", "palm.site", pad.site,
      "the palm needs a finite upward face flush with the kneeling ground",
      "place the entire palm face on the ground plane");

  const hand: AutoMovieHumanoidBone = `${side}Hand`;
  const fingers: AutoMovieHumanoidBone[] = body.colliders.bones.filter(
    (bone): boolean => bone.startsWith(side) && HUMAN_ARM_CLEARANCE_DIGITS.test(bone),
  );
  const identity = AutoMovieEngineQuaternion.identity();
  const offset = HumanHand.prepareOffset(body, side, "palm", "flat")();
  const reach = prepareHandReach(body, side, "palm", "flat")(
    context.entry.posture,
  );
  const standoff: number = Math.max(0, reach(identity, offset.normal));
  const target: IAutoMovieMotionFrameTarget = {
    type: "world",
    transform: {
      position: AutoMovieEngineVector3.add(
        face.frame.position,
        AutoMovieEngineVector3.scale(normal, standoff),
      ),
      rotation: face.frame.rotation,
    },
  };
  const goal: IAutoMovieMotionHumanEffectorGoal = {
    effector: { type: "hand", side, surface: "palm" },
    target,
    align: "contact",
    freedom: {
      type: "slab",
      normal: AutoMovieEngineVector3.normalize(offset.normal),
    },
  };
  const facePoint = prepareHumanMaterialContactPoint(face);
  const faceQuery = AutoMovieEnginePhysics.preparePhysicalShapeFaceContact(
    { position: { x: 0, y: 0, z: 0 }, rotation: identity },
    face.outline,
  );
  const palmMaterial = prepareHumanMaterialContactBody(body, [hand], faceQuery);
  const palmGround = prepareGroundPoint(body, [hand, ...fingers]);
  const palmFrame = AutoMovieMotionHumanHandFrame.prepareOf(
    body,
    side,
    "palm",
    "flat",
  );
  const show = AutoMovieMotionHumanPosture.prepareDisplay(
    body,
    context.entry.pose,
  );
  const bones = preparePoseBones(body);
  const ground = LEGS.map((bone) =>
    prepareGroundPoint(
      body,
      bone === "leftFoot"
        ? [bone, "leftToes"]
        : bone === "rightFoot"
          ? [bone, "rightToes"]
          : [bone],
    ),
  );
  const centre = AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassPlace(
    body.massModel,
  );
  const lean = prepareHumanTrunkPoseLean(body);
  const hinge = prepareHumanTrunkPoseHingeWithin(
    body,
    [side],
    context.subject,
    "palm.site",
  );
  const margin = AutoMovieMotionHumanDefaults.number(context, {
    key: "reach.margin",
  });
  const { upperArm, forearm } = body.measure;
  const reachWithBend: number = Math.sqrt(
    upperArm ** 2 + forearm ** 2 +
    2 * upperArm * forearm * Math.cos(margin.value * Math.PI / 180),
  );
  const ease = AutoMovieEngineMotionSampling.prepareMinimumJerk().share;

  return (descent: IAutoMovieMotionHumanPreparedPart): IAutoMovieMotionHumanPreparedPart => {
    if (!LEGS.every((bone): boolean => descent.contacts.some((window): boolean =>
      window.part === bone && window.end === 1 && window.start <= rested / end &&
      (bone.endsWith("Foot") ? window.kind === "plant" : window.kind === "bear" && window.material !== undefined),
    )))
      throw refusal("base", "palm", pad,
        "the descent has no uninterrupted bearing on both knees and feet from the join",
        "place both knees and feet where they retain ground contact");

    const stance = AutoMovieMotionHumanAuthoring.over(context, [descent]);
    const opening: IAutoMovieMotionHumanPosture = prepareReadHumanStance(stance)(
      rested,
    );
    const openingPose: IAutoMoviePose = show({ ...opening, limbs: {} });
    const wrist: IAutoMovieHumanLimbGoal = prepareHumanReachTrajectoryArm(context, {
      side, goal, shape: "flat", opening: arrival, contact: arrival, back: 0,
      uses: [], variations: [],
    })(opening, arrival);
    const angle: number = hinge(opening)([
      {
        side,
        point: wrist.point,
        rotation: wrist.rotation!,
        reach: reachWithBend,
      },
    ]);

    // Keep the hip axis fixed through the arc. A linear root translation
    // would move that axis between the keys and shift the knee chain.
    function withHinge(
      read: IAutoMovieMotionHumanPreparedPosture["read"],
    ): IAutoMovieMotionHumanPreparedPosture["read"] {
      return (t, projection, evaluation): IAutoMovieMotionHumanPosture => {
        const posture: IAutoMovieMotionHumanPosture = read(
          t,
          projection,
          evaluation,
        );
        return t <= rested
          ? posture
          : lean(posture, angle * ease((t - rested) / (arrival - rested)));
      };
    }
    const tipped: IAutoMovieMotionHumanPreparedPart = {
      ...descent,
      tracks: descent.tracks.map((track): IAutoMovieMotionHumanPreparedTrack =>
        track.type !== "posture" ? track : {
          ...track,
          still: { start: arrival, end },
          legsStill: { start: arrival, end },
          read: withHinge(track.read),
          ...(track.prepareRead === undefined ? {} : {
            prepareRead: (channels: readonly AutoMovieMotionHumanChannel[]) =>
              withHinge(track.prepareRead!(channels)),
          }),
        },
      ),
    };
    const arm: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanReach.arm(
      AutoMovieMotionHumanAuthoring.over(
        {
          ...context,
          entry: { ...context.entry, pose: openingPose, posture: opening },
        },
        [tipped],
      ),
      {
        phases,
        side,
        shape: "flat",
        start: props.times.settled,
        recourse: [],
        stages: [{ type: "goal", goal, start: pad.arrival, touch: true }],
      },
    );
    const held: IAutoMovieMotionHumanPosture = prepareHumanBeneath(
      AutoMovieMotionHumanAuthoring.over(context, [tipped, arm]),
    )(arrival);
    const shown: IAutoMovieResolvedBones = bones(show(held));
    const before: IAutoMovieResolvedBones = bones(openingPose);
    const feetAndKnees = LEGS.map((bone, index): IAutoMovieVector3 => {
      const id: number = AutoMovieEngineBoneIndex[bone];
      const entered: IAutoMovieResolvedBone = before[id]!;
      const placed: IAutoMovieResolvedBone = shown[id]!;
      const bearing: IAutoMovieVector3 | undefined = ground[index]!(shown);
      const clearance: number = (bearing?.y ?? Infinity) - height;
      if (bearing === undefined || Math.abs(clearance) > AutoMovieEngineFilmTolerance.SITE ||
          AutoMovieEngineVector3.distance(entered.worldPosition, placed.worldPosition) >
            AutoMovieEngineFilmTolerance.SLIP ||
          AutoMovieEngineQuaternion.angle(entered.worldRotation, placed.worldRotation) > ATTITUDE)
        throw refusal("base", "palm", { bone, clearance },
          "the palm hinge loses a retained knee or foot",
          "place the palm where the trunk can reach without moving its knee or foot supports");
      return bearing;
    });
    const flat = palmFrame(shown);
    const site = facePoint(flat.point);
    const material = palmMaterial(shown, face.frame);
    const lowest: number = (palmGround(shown)?.y ?? -Infinity) - height;
    if (site === undefined || AutoMovieEngineVector3.length(site.point) > AutoMovieEngineFilmTolerance.SITE ||
        AutoMovieEngineVector3.dot(flat.normal, normal) > -Math.cos(ATTITUDE) ||
        material === undefined || Math.abs(material.clearance) > AutoMovieEngineFilmTolerance.SITE ||
        lowest < -AutoMovieEngineFilmTolerance.RIGID)
      throw refusal("reach", "palm.site", {
        site: pad.site, gap: site === undefined ? undefined : AutoMovieEngineVector3.length(site.point),
        palm: material?.clearance, exterior: lowest,
      }, "the displayed palm does not land flat within its finite site",
      "place and face the pad where the palm and fingers can lie above the floor");

    const supportPoints: readonly IAutoMovieVector3[] = [...feetAndKnees, ...(material.patch ?? [material.point]).map(
      (point): IAutoMovieVector3 => AutoMovieEngineVector3.add(
        face.frame.position,
        AutoMovieEngineQuaternion.rotateVector(face.frame.rotation, point),
      ),
    )];
    const balanceMargin: number =
      AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassMargin(supportPoints)(
        centre(shown),
      );
    if (balanceMargin < 0)
      throw refusal("base", "palm", balanceMargin,
        "the displayed centre of mass lies outside the retained supports by the signed margin in metres",
        "place a floor face where the kneeling body balances over its knees, feet and palm");

    return joinHumanParts([
      tipped,
      arm,
      prepareHumanPart({
        events: [{ name: "palmContact", time: arrival }],
        contacts: [
          {
            part: hand,
            kind: "bear",
            start: arrival / end,
            end: 1,
            support: {
              kind: "prop",
              subject: pad.prop,
              point: pad.site,
              carries: false,
            },
            material,
          },
        ],
        claims: [
          {
            entity: pad.prop,
            site: pad.site,
            role: "grip",
            holder: { entity: context.subject, effector: hand },
            start: arrival,
            end: Infinity,
          },
        ],
        defaults: [margin.use],
      }),
    ]);
  };
}

/** Find the lowest exterior point from the displayed bones already read. */
function prepareGroundPoint(
  body: IAutoMovieMotionHumanActionContext["body"],
  names: readonly AutoMovieHumanoidBone[],
): (shown: IAutoMovieResolvedBones) => IAutoMovieVector3 | undefined {
  const placed = prepareHumanCollidersPlaced(body, names, ({ shapes }) =>
    shapes.map(AutoMovieEnginePhysics.preparePhysicalShapeSurfaceAnchor),
  );
  return (shown): IAutoMovieVector3 | undefined => {
    let lowest: IAutoMovieVector3 | undefined;
    for (const { pose, prepared } of placed(shown)) {
      const direction: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(pose.rotation),
        DOWN,
      );
      for (const anchor of prepared) {
        const { point } = anchor(pose, direction);
        if (lowest === undefined || point.y < lowest.y) lowest = point;
      }
    }
    return lowest;
  };
}

function refusal(
  kind: "affordance" | "base" | "parameter" | "reach",
  axis: string,
  value: unknown,
  reason: string,
  fix: string,
): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({ kind, axis, value, reason, fix });
}
