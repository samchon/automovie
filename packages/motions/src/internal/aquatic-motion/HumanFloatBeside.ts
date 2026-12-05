import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineHumanoidSurfaceRays,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFloatBeside,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanTrunkRegion } from "../trunk-pose/prepareHumanTrunkRegion";
import { trajectoryArmGoal } from "../arm-placement/trajectoryArmGoal";
import { prepareExerciseKeyFrom } from "../exercise-keys/prepareExerciseKeyFrom";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanFrameForward } from "../floor-support/crawl/humanFrameForward";
import { humanFrameHeading } from "../reference-frames/humanFrameHeading";
import { prepareHumanFramePoint } from "../reference-frames/prepareHumanFramePoint";
import { prepareHumanShapeBlend } from "../pose-shape-blend/prepareHumanShapeBlend";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import {
  HUMAN_FLOAT_BESIDE_FORM_PITCH,
  HUMAN_FLOAT_BESIDE_FORM_NECK,
  HUMAN_FLOAT_BESIDE_FORM_HIP,
  HUMAN_FLOAT_BESIDE_FORM_KNEE,
  HUMAN_FLOAT_BESIDE_FORM_ORIGIN,
  HUMAN_FLOAT_BESIDE_FORM_CLEAR,
  HUMAN_FLOAT_BESIDE_FORM_REACH_SHARE,
  HUMAN_FLOAT_BESIDE_FORM_TRAIL,
  HUMAN_FLOAT_BESIDE_FORM_ARC,
  HUMAN_FLOAT_BESIDE_FORM_KICK,
  HUMAN_FLOAT_BESIDE_FORM_REACH,
} from "./HumanFloatBesideForm";
import { prepareHumanMountRiderHold, HUMAN_MOUNT_RIDER_CENTRE } from "../rider-placement/mount-transfers/HumanMountRider";
import { HumanRideHands, type IHumanRideHandsMaterialGrip } from "../rider-placement/riding/HumanRideHands";
import type { IHumanRideHandsHands } from "../rider-placement/riding/IHumanRideHandsHands";
import { humanFloatBesideAdmit } from "./humanFloatBesideAdmit";
import { prepareKey as aquaticPosturePrepareKey } from "../aquatic-support/aquatic-posture/prepareKey";
import { markers as aquaticPostureMarkers } from "../aquatic-support/aquatic-posture/markers";
import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";
import { prepareFloat as humanWaterPrepareFloat } from "./human-water/prepareFloat";
import { translate as aquaticPostureTranslate } from "../aquatic-support/aquatic-posture/translate";

/**
 * Slide off a swimming horse to its upstream side and float beside it, one hand
 * on its mane.
 *
 * A rider crossing water too deep for the horse to wade slides off on the
 * upstream side, keeps hold of the mane and floats prone beside the horse,
 * kicking, while it swims; the current then presses the rider against the horse
 * rather than under it. The float's height is the water's own trim of the posed
 * shape (`HumanWater.float`, the immersed swim's buoyancy), raised until the
 * mouth clears the surface by `CLEAR` where buoyancy alone leaves it under: the
 * held mane carries the rest. The near shoulder keeps `REACH_SHARE` of the
 * arm's length from the held part, `TRAIL` degrees behind its lateral line, so
 * the body follows the horse's actual moving mane; the slide-off blends the
 * seated entry, carried with the horse, into that float over `transition`, its
 * path lifted by `ARC` over the saddle's side.
 *
 * The author gives the total `seconds` and the `transition` into the float; a
 * flutter kick cycle is provisional (missing a measured swimmer's kick rate).
 */
export const HumanFloatBeside: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanFloatBeside> =
  {
    name: "floatBeside",
    interrupts: {},
    plan: planHumanFloatBeside,
  };

/**
 * Place the floating body beside the horse's moving held part and verify the
 * displayed hand on it.
 */
function planHumanFloatBeside(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanFloatBeside>,
): IAutoMovieMotionHumanActionPlan {
  const {
    on,
    side,
    hold = "mane",
    water,
    duration,
    transition,
  } = context.params;
  const body: IAutoMovieMotionHumanBody = context.body;
  const events: IAutoMovieMotionEvent[] = humanFloatBesideAdmit(context.params);
  const support: IAutoMovieMotionHumanPropReader = context.prop(on);
  const part: IAutoMovieAffordance | undefined = support.prop.affordances?.find(
    (contact: IAutoMovieAffordance): boolean => contact.id === hold,
  );
  const aperture: number | undefined = part?.aperture;
  if (part === undefined || aperture === undefined || aperture <= 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "hold",
      value: hold,
      feasible: null,
      reason: `${on}.${hold} does not describe a part with an actual aperture to hold`,
      fix: "Name the horse's actual mane or saddle grip.",
    });

  // The hand nearer the horse holds; the horse's left is +X in its frame as in the body's.
  const near: AutoMovieHumanSide = side === "left" ? "right" : "left";
  const sign: number = side === "left" ? 1 : -1;
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const first: IAutoMovieRigidTransform = support.frame(context.offset);
  const { gripsAt, closures }: IHumanRideHandsHands = HumanRideHands(
    {
      ...context,
      params: {
        on,
        duration,
        hands: near === "left" ? { left: hold } : { right: hold },
      },
    },
    on,
    support,
    entry,
    first,
    transition,
  );

  // The float shape at a fixed root, its legs at a share of their flutter.
  const keyed: ReturnType<typeof aquaticPosturePrepareKey> =
    aquaticPosturePrepareKey(entry);
  const keyOf: ReturnType<typeof prepareExerciseKeyFrom> =
    prepareExerciseKeyFrom(body);
  function shape(swing: number): IAutoMovieMotionHumanPosture {
    return {
      ...keyed(
        keyOf(
          {
            pitch: HUMAN_FLOAT_BESIDE_FORM_PITCH,
            neck: HUMAN_FLOAT_BESIDE_FORM_NECK,
          },
          { shoulder: 40, raise: 20, elbow: 30 },
          {
            hip:
              HUMAN_FLOAT_BESIDE_FORM_HIP[0] + HUMAN_FLOAT_BESIDE_FORM_HIP[1] * swing,
            knee:
              HUMAN_FLOAT_BESIDE_FORM_KNEE[0] +
              HUMAN_FLOAT_BESIDE_FORM_KNEE[1] * swing,
          },
          {
            hip:
              HUMAN_FLOAT_BESIDE_FORM_HIP[0] - HUMAN_FLOAT_BESIDE_FORM_HIP[1] * swing,
            knee:
              HUMAN_FLOAT_BESIDE_FORM_KNEE[0] -
              HUMAN_FLOAT_BESIDE_FORM_KNEE[1] * swing,
          },
        ),
        HUMAN_FLOAT_BESIDE_FORM_ORIGIN,
      ),
      yaw: 0,
    };
  }
  const still: IAutoMovieMotionHumanPosture = shape(0);
  const arm: IAutoMovieResolvedBones = aquaticPostureMarkers(
    body,
    near === "left"
      ? ["leftUpperArm", "leftLowerArm", "leftHand"]
      : ["rightUpperArm", "rightLowerArm", "rightHand"],
  )(still);
  const upper: number =
    near === "left"
      ? AutoMovieEngineBoneIndex.leftUpperArm
      : AutoMovieEngineBoneIndex.rightUpperArm;
  const lower: number =
    near === "left"
      ? AutoMovieEngineBoneIndex.leftLowerArm
      : AutoMovieEngineBoneIndex.rightLowerArm;
  const wrist: number =
    near === "left"
      ? AutoMovieEngineBoneIndex.leftHand
      : AutoMovieEngineBoneIndex.rightHand;
  const shoulder: IAutoMovieVector3 = arm[upper]!.worldPosition;
  // The palm socket's own offset from the wrist (`HumanHand.prepareOffset`).
  const socketed: ReturnType<ReturnType<typeof humanHandPrepareOffset>> =
    humanHandPrepareOffset(body, near, "palm")();
  const length: number =
    AutoMovieEngineVector3.distance(shoulder, arm[lower]!.worldPosition) +
    AutoMovieEngineVector3.distance(
      arm[lower]!.worldPosition,
      arm[wrist]!.worldPosition,
    ) +
    AutoMovieEngineVector3.length(socketed.point);
  const trim: number | null = humanWaterPrepareFloat(body, {
    surface: water,
  })(preparePoseBones(body)(prepareResolveHumanPosture(body)(still).pose));
  const height: number = Math.max(
    trim ?? -Infinity,
    water +
      HUMAN_FLOAT_BESIDE_FORM_CLEAR -
      prepareHumanTrunkRegion({ body, region: "mouth" })(still).point.y,
  );
  const reach: number = HUMAN_FLOAT_BESIDE_FORM_REACH_SHARE * length;
  const rise: number =
    gripsAt(context.offset, first)[near]!.point.y - (height + shoulder.y);
  if (Math.abs(rise) >= reach)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "hold",
      value: rise,
      feasible: {
        kind: "range",
        minimum: -reach,
        maximum: reach,
        unit: "m",
      },
      reason: `${on}.${hold} is ${rise.toFixed(2)} m above the floating shoulder, beyond the ${reach.toFixed(2)} m the arm keeps`,
      fix: "Hold a part nearer the water, such as the saddle.",
    });
  const out: number = Math.sqrt(reach * reach - rise * rise);
  const beside: IAutoMovieVector3 = {
    x: sign * out * Math.cos((HUMAN_FLOAT_BESIDE_FORM_TRAIL * Math.PI) / 180),
    y: 0,
    z: -out * Math.sin((HUMAN_FLOAT_BESIDE_FORM_TRAIL * Math.PI) / 180),
  };
  const slide: ReturnType<typeof prepareHumanShapeBlend> =
    prepareHumanShapeBlend(entry.joints, still.joints);
  // The palm's skin under its socket, found once on the body's own surface at rest, in the socket bone's frame.
  const socket: IAutoMovieHumanoidSurfaces.IFrame =
    body.surfaces.sockets[near === "left" ? "palmLeft" : "palmRight"];
  const rays: ReturnType<typeof AutoMovieEngineHumanoidSurfaceRays.prepareTools> =
    AutoMovieEngineHumanoidSurfaceRays.prepareTools(
      body.skeleton,
      body.profile,
    );
  const rest: IAutoMovieResolvedBone = rays.at(socket.bone);
  const palm: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(rest.worldRotation),
    AutoMovieEngineVector3.subtract(
      rays.exit(
        socket.bone,
        AutoMovieEngineVector3.add(
          rest.worldPosition,
          AutoMovieEngineQuaternion.rotateVector(
            rest.worldRotation,
            socket.point,
          ),
        ),
        AutoMovieEngineQuaternion.rotateVector(
          rest.worldRotation,
          socket.normal,
        ),
      ),
      rest.worldPosition,
    ),
  );
  const run: number = (part.length ?? 0) / 2;
  // The palm socket's depth along the palm's normal, which the hold keeps the wrist off the part's skin, and its reach along the fingers.
  const depth: number = AutoMovieEngineVector3.dot(
    socketed.point,
    socketed.normal,
  );
  const ahead: number = AutoMovieEngineVector3.dot(
    socketed.point,
    socketed.forward,
  );
  const requested: readonly AutoMovieHumanoidBone[] = [socket.bone];
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body, requested);
  const posed: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    requested,
  );
  const holdHand: ReturnType<typeof prepareHumanMountRiderHold> =
    prepareHumanMountRiderHold(body, near);
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();

  /**
   * The float placed beside the held part at a film second, its legs at a share
   * of their flutter.
   */
  function float(
    frame: IAutoMovieRigidTransform,
    grip: IAutoMovieVector3,
    swing: number,
  ): IAutoMovieMotionHumanPosture {
    const yaw: number = humanFrameHeading(frame.rotation);
    const at: IAutoMovieVector3 = prepareHumanFramePoint({
      origin: grip,
      yaw,
    })(beside);
    const offset: IAutoMovieVector3 = prepareHumanFramePoint({
      origin: HUMAN_FLOAT_BESIDE_FORM_ORIGIN,
      yaw,
    })(shoulder);
    return {
      ...shape(swing),
      yaw,
      root: { x: at.x - offset.x, y: height, z: at.z - offset.z },
    };
  }
  // The law's goal: the near hand on the held part where the horse has it
  // at every second.
  const goals: IAutoMovieMotionHumanActionPlan = {
    end: duration,
    hands: [near],
    events,
    contacts: [
      {
        part: `${near}Hand`,
        kind: "grip",
        start: 0,
        end: 1,
        support: { kind: "prop", subject: on },
      },
    ],
    posture(t, _channels): IAutoMovieMotionHumanPosture {
      const clamped: number = Math.max(0, Math.min(duration, t));
      const film: number = context.offset + clamped;
      const frame: IAutoMovieRigidTransform = support.frame(film);
      const grip: IHumanRideHandsMaterialGrip = gripsAt(film, frame)[near]!;
      let torso: IAutoMovieMotionHumanPosture;
      if (clamped < transition) {
        // The seated entry is carried with the horse while it blends into the float, lifted over the saddle's side.
        const u: number = share(clamped / transition);
        const to: IAutoMovieMotionHumanPosture = float(frame, grip.point, 0);
        const from: IAutoMovieMotionHumanPosture = aquaticPostureTranslate(
          entry,
          AutoMovieEngineVector3.add(
            entry.root,
            AutoMovieEngineVector3.subtract(frame.position, first.position),
          ),
        );
        torso = {
          ...to,
          root: AutoMovieEngineVector3.add(
            AutoMovieEngineVector3.prepareLerp(from.root, to.root)(u),
            {
              x: 0,
              y: 4 * HUMAN_FLOAT_BESIDE_FORM_ARC * u * (1 - u),
              z: 0,
            },
          ),
          yaw: from.yaw + (to.yaw - from.yaw) * u,
          pitch: from.pitch + (to.pitch - from.pitch) * u,
          roll: from.roll + (to.roll - from.roll) * u,
          joints: slide(u),
          rotation:
            from.rotation === undefined
              ? undefined
              : {
                  about: AutoMovieEngineVector3.prepareLerp(
                    from.rotation.about,
                    to.root,
                  )(u),
                  turn: AutoMovieEngineQuaternion.prepareSlerp(
                    from.rotation.turn,
                    AutoMovieEngineQuaternion.identity(),
                  )(u),
                },
        };
      } else {
        // The flutter grows from rest over its first cycle, so the kick starts without a jump in speed.
        const kicking: number = clamped - transition;
        torso = float(
          frame,
          grip.point,
          share(Math.min(1, kicking / HUMAN_FLOAT_BESIDE_FORM_KICK)) *
            Math.sin((2 * Math.PI * kicking) / HUMAN_FLOAT_BESIDE_FORM_KICK),
        );
      }
      // The hold seats its palm station (`CENTRE` hand lengths along the fingers) on the part; the grip it is given is moved round the part so this hand's own palm socket lands there instead.
      const across: IAutoMovieVector3 | undefined =
        grip.axis === undefined
          ? undefined
          : AutoMovieEngineVector3.cross(grip.axis, grip.normal);
      // The fingers keep the side the hold was taken on (`sideRideGrips`, chosen once where it begins): a side re-taken against the floating torso's heading at every second would turn the hand over on the part.
      const turn: NonNullable<IHumanRideHandsMaterialGrip["across"]> =
        grip.across ??
        (across !== undefined &&
        AutoMovieEngineVector3.dot(across, humanFrameForward(torso.yaw)) < 0
          ? -1
          : 1);
      const seated: IHumanRideHandsMaterialGrip =
        across === undefined || AutoMovieEngineVector3.length(across) < 1e-6
          ? { ...grip, palmDepth: depth }
          : {
              ...grip,
              palmDepth: depth,
              across: turn,
              point: AutoMovieEngineVector3.addScaled(
                grip.point,
                AutoMovieEngineVector3.scale(
                  AutoMovieEngineVector3.normalize(across),
                  turn,
                ),
                HUMAN_MOUNT_RIDER_CENTRE * body.measure.hand - ahead,
              ),
            };
      const hand: ReturnType<ReturnType<typeof prepareHumanMountRiderHold>> =
        holdHand(
          torso,
          seated,
          1,
          (near === "left" ? closures.left : closures.right) ?? {},
        );
      const shown: IAutoMovieMotionHumanPosture = {
        ...torso,
        limbs:
          near === "left"
            ? { ...torso.limbs, leftArm: hand.arm }
            : { ...torso.limbs, rightArm: hand.arm },
        joints: { ...torso.joints, ...hand.fingers },
      };
      const pose: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
        resolve(shown);
      const bones: IAutoMovieResolvedBones = posed(pose.pose);
      // The displayed palm's skin, carried by its bone, must lie on the held part's skin about its run.
      const bone: IAutoMovieResolvedBone =
        bones[AutoMovieEngineBoneIndex[socket.bone]]!;
      const skin: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        bone.worldPosition,
        AutoMovieEngineQuaternion.rotateVector(bone.worldRotation, palm),
      );
      const axis: IAutoMovieVector3 =
        grip.axis ??
        AutoMovieEngineQuaternion.rotateVector(
          AutoMovieEngineQuaternion.multiply(
            frame.rotation,
            part.frame.rotation,
          ),
          { x: 1, y: 0, z: 0 },
        );
      const along: number = Math.max(
        -run,
        Math.min(
          run,
          AutoMovieEngineVector3.dot(
            AutoMovieEngineVector3.subtract(skin, grip.point),
            axis,
          ),
        ),
      );
      const miss: number = Math.abs(
        AutoMovieEngineVector3.distance(
          skin,
          AutoMovieEngineVector3.addScaled(grip.point, axis, along),
        ) -
          aperture / 2,
      );
      if (miss > HUMAN_FLOAT_BESIDE_FORM_REACH)
        throw new AutoMovieMotionHumanRefusal({
          kind: "affordance",
          axis: "holdReach",
          value: miss,
          feasible: {
            kind: "range",
            minimum: 0,
            maximum: HUMAN_FLOAT_BESIDE_FORM_REACH,
            unit: "m",
          },
          reason: `the displayed ${near} hand misses ${on}.${hold} by ${miss} m at film second ${film}`,
          fix: "Hold a part the floating arm reaches.",
        });
      return shown;
    },
  };

  // The near arm keeps the mane on one planned trajectory from the seat into
  // the float, so it never changes branch as the horse swims on.
  return trajectoryArmGoal({
    context,
    plan: goals,
    side: near,
    span: {
      start: 0,
      ready: transition,
      relax: duration,
      end: duration,
    },
  });
}
