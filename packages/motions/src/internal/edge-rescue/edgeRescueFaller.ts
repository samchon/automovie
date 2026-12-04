import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineGravity,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEdgeRescue,
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { LIE_DOWN_POSES } from "../floor-support/recovery/LIE_DOWN_POSES";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import {
  prepareStuntFallOffset,
} from "../human-reaction/fall/stunt-fall-pose/prepareStuntFallOffset";
import {
  prepareStuntFallRest,
} from "../human-reaction/fall/stunt-fall-pose/prepareStuntFallRest";
import { placeStuntFallAt } from "../human-reaction/fall/stunt-fall-pose/placeStuntFallAt";
import {
  prepareStuntFallBlend,
} from "../human-reaction/fall/stunt-fall-pose/prepareStuntFallBlend";
import type { IEdgeRescueScene } from "./IEdgeRescueScene";

/*
 * The faller's part in an edge rescue, closed form over the shared scene:
 * hanging by both hands from the lip, facing the wall; at release falling
 * freely, the right hand drawn out to the grip as the body drops to it; once
 * caught, hanging by the right hand from the grip as the rescuer hauls it; then
 * coming over the lip, the hips lifted `OVER` above it, into a kneel on the top
 * facing the rescuer. A missed catch falls on to the ground and collapses
 * supine.
 * Parameter context: The faller's context.
 * Parameter p: The parameters.
 * Parameter scene: The shared scene.
 * Returns: The faller's plan.
 */
export function edgeRescueFaller(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanEdgeRescue.IParams>,
  p: IAutoMovieMotionHumanEdgeRescue.IParams,
  scene: IEdgeRescueScene,
): IAutoMovieMotionHumanActionPlan {
  const body: IAutoMovieMotionHumanBody = context.body;
  const g: number = AutoMovieEngineGravity.STANDARD;
  // Facing the wall, against the way out.
  const yaw: number = (Math.atan2(-scene.out.x, -scene.out.z) * 180) / Math.PI;
  const hang: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 0, z: 0 },
    yaw,
    pitch: HANG.pitch,
    roll: HANG.roll,
    joints: HANG.joints,
    limbs: {},
  };
  const bones: IAutoMovieResolvedBones = preparePoseBones(body)(
    prepareResolveHumanPosture(body)(hang).pose,
  );
  const rightHand: IAutoMovieVector3 =
    bones[AutoMovieEngineBoneIndex.rightHand]!.worldPosition;
  const hands: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
    bones[AutoMovieEngineBoneIndex.leftHand]!.worldPosition,
    rightHand,
  )(0.5);
  const toes: number = Math.min(
    bones[AutoMovieEngineBoneIndex.leftToes]!.worldPosition.y,
    bones[AutoMovieEngineBoneIndex.rightToes]!.worldPosition.y,
  );
  const clear: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    scene.out,
    CLEAR,
  );
  const hung: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    AutoMovieEngineVector3.subtract(scene.lip, hands),
    clear,
  );
  function byRight(grip: IAutoMovieVector3): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.subtract(grip, rightHand),
      clear,
    );
  }
  const kneelPose: IAutoMovieMotionHumanPosture = {
    root: AutoMovieEngineVector3.add(
      { ...scene.lip },
      AutoMovieEngineVector3.scale(scene.out, -0.6),
    ),
    yaw,
    pitch: LIE_DOWN_POSES.kneel.pitch,
    roll: LIE_DOWN_POSES.kneel.roll,
    joints: LIE_DOWN_POSES.kneel.joints,
    limbs: {},
  };
  const kneelRoot: IAutoMovieVector3 = { ...kneelPose.root, y: scene.lip.y };
  const entry: IAutoMovieMotionHumanPosture = {
    ...context.entry.posture,
    limbs: {},
  };
  const fallTo: number = scene.lip.y - scene.grip.y;
  const ground: number = 0;
  const missFall: number = Math.sqrt(
    (2 * Math.max(0, hung.y + toes - ground)) / g,
  );
  const end: number = scene.holds
    ? scene.end
    : scene.release + missFall + COLLAPSE;
  const supine: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 0, z: 0 },
    yaw,
    pitch: LIE_DOWN_POSES.supine.pitch,
    roll: LIE_DOWN_POSES.supine.roll,
    joints: LIE_DOWN_POSES.supine.joints,
    limbs: {},
  };
  function at(root: IAutoMovieVector3): IAutoMovieMotionHumanPosture {
    return { ...hang, root };
  }

  // The landed body's hips offset from its root, the hang's own.
  const landedHips: IAutoMovieVector3 = prepareStuntFallOffset(body)(
    at({ x: 0, y: 0, z: 0 }),
  );
  // A missed fall's landing, its collapse and where the collapse rests.
  const landed: IAutoMovieMotionHumanPosture | undefined = scene.holds
    ? undefined
    : at({ ...hung, y: hung.y - (hung.y + toes - ground) });
  const lying: IAutoMovieMotionHumanPosture | undefined =
    landed === undefined
      ? undefined
      : placeStuntFallAt(
          supine,
          { ...landed.root, y: ground + 0.12 },
          { x: 0, y: 0, z: 0 },
        );
  const collapsedAt: IAutoMovieVector3 | undefined =
    landed === undefined
      ? undefined
      : {
          x: landed.root.x + landedHips.x,
          y: ground,
          z: landed.root.z + landedHips.z,
        };
  // A caught fall's grip, and the climb over the lip from the grip at the
  // kneel by way of a waypoint to the kneel.
  const gripped: IAutoMovieVector3 | undefined = scene.holds
    ? byRight(scene.grip)
    : undefined;
  const climbed: IAutoMovieMotionHumanPosture | undefined = scene.holds
    ? at(byRight(scene.gripAt(scene.kneel)))
    : undefined;
  const waypoint: IAutoMovieVector3 | undefined =
    climbed === undefined
      ? undefined
      : {
          ...AutoMovieEngineVector3.prepareLerp(climbed.root, kneelRoot)(0.5),
          y: Math.max(climbed.root.y, scene.lip.y + OVER),
        };
  const kneeled: IAutoMovieMotionHumanPosture = {
    ...kneelPose,
    root: kneelRoot,
  };
  // What each moment reads, prepared once from the postures it moves between.
  const { share }: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
  > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const settle: ReturnType<typeof prepareStuntFallBlend> =
    prepareStuntFallBlend(entry, at(hung));
  const rest: ReturnType<typeof prepareStuntFallRest> =
    prepareStuntFallRest(body);
  const collapse: ReturnType<typeof prepareStuntFallBlend> | undefined =
    landed === undefined || lying === undefined
      ? undefined
      : prepareStuntFallBlend(landed, lying);
  const climb: ReturnType<typeof prepareStuntFallBlend> | undefined =
    climbed === undefined
      ? undefined
      : prepareStuntFallBlend(climbed, kneeled);
  const rise: ((u: number) => IAutoMovieVector3) | undefined =
    climbed === undefined || waypoint === undefined
      ? undefined
      : AutoMovieEngineVector3.prepareLerp(climbed.root, waypoint);
  const settleDown: ((u: number) => IAutoMovieVector3) | undefined =
    waypoint === undefined
      ? undefined
      : AutoMovieEngineVector3.prepareLerp(waypoint, kneelRoot);
  const posture: IAutoMovieMotionHumanActionPlan["posture"] = (
    t: number,
  ): IAutoMovieMotionHumanPosture => {
    // Read clamped to the scene.
    const within: number = Math.max(0, Math.min(end, t));
    if (within < scene.release)
      return within >= SETTLE ? at(hung) : settle(share(within / SETTLE));
    const s: number = within - scene.release;
    if (!scene.holds) {
      if (s < missFall) return at({ ...hung, y: hung.y - 0.5 * g * s * s });
      // The collapse rests its own lowest collider on the floor at every
      // instant, so no part passes under it on the way down.
      return rest(
        collapse!(share(Math.min(1, (s - missFall) / COLLAPSE))),
        collapsedAt!,
      );
    }
    if (within < scene.caught) {
      // Falling to the grip, the body drawn out to it as it drops.
      const u: number = Math.min(1, s / (scene.caught - scene.release));
      const target: IAutoMovieVector3 = gripped!;
      return at({
        x: hung.x + (target.x - hung.x) * share(u),
        y: hung.y - Math.min(fallTo, 0.5 * g * s * s),
        z: hung.z + (target.z - hung.z) * share(u),
      });
    }
    if (within < scene.kneel) return at(byRight(scene.gripAt(within)));
    // Over the lip: up to the waypoint, then down into the kneel.
    const u: number = (within - scene.kneel) / (scene.end - scene.kneel);
    const root: IAutoMovieVector3 =
      u < 0.5 ? rise!(share(u * 2)) : settleDown!(share(u * 2 - 1));
    const shaped: IAutoMovieMotionHumanPosture = climb!(share(u));
    return { ...shaped, root };
  };

  const ratio = (t: number): number => Math.min(1, t / end);
  const lip: IAutoMovieMotionHumanContactWindow["support"] = {
    kind: "prop",
    subject: p.ledge,
  };
  const contacts: IAutoMovieMotionHumanContactWindow[] = [
    {
      part: "leftHand",
      kind: "grip",
      support: lip,
      start: ratio(SETTLE),
      end: ratio(scene.release),
    },
    {
      part: "rightHand",
      kind: "grip",
      support: lip,
      start: ratio(SETTLE),
      end: ratio(scene.release),
    },
  ];
  if (scene.holds)
    contacts.push(
      {
        part: "rightHand",
        kind: "grip",
        support: { kind: "person", subject: p.partner, bone: "rightHand" },
        start: ratio(scene.caught),
        end: ratio(scene.kneel),
      },
      {
        part: "leftLowerLeg",
        kind: "bear",
        support: lip,
        start: ratio(scene.end - 0.2),
        end: 1,
      },
      {
        part: "rightLowerLeg",
        kind: "bear",
        support: lip,
        start: ratio(scene.end - 0.2),
        end: 1,
      },
    );
  else
    contacts.push({
      part: "back",
      kind: "lie",
      support: { kind: "ground" },
      start: ratio(scene.release + missFall + COLLAPSE * 0.8),
      end: 1,
    });
  return {
    end,
    events: [
      { name: "release", time: Math.min(end, scene.release) },
      ...(scene.holds
        ? [
            { name: "catch", time: Math.min(end, scene.caught) },
            { name: "haul", time: Math.min(end, scene.haul) },
            { name: "over", time: Math.min(end, scene.kneel) },
          ]
        : [{ name: "ground", time: Math.min(end, scene.release + missFall) }]),
    ],
    contacts,
    base: { kind: scene.holds ? "kneeling" : "lying" },
    posture,
    yields: [],
  };
}

/*
 * Seconds the faller takes to settle from its entry into the hang
 * (provisional).
 */
const SETTLE: number = 0.3;

/*
 * How far out from the lip the hanging body's hands sit, metres: the wall's
 * face clear of the knuckles (provisional).
 */
const CLEAR: number = 0.05;

/*
 * How far up past the lip the hips clear it as the faller comes over, metres
 * (provisional).
 */
const OVER: number = 0.15;

/*
 * Seconds a missed faller takes to collapse on the ground (provisional).
 */
const COLLAPSE: number = 0.5;

/*
 * The hang: arms up on the lip, the body hanging straight (provisional angles,
 * degrees).
 */
const HANG: IAutoMovieMotionHumanLieDown.IPose = {
  pitch: 0,
  roll: 0,
  joints: {
    leftUpperLeg: [5, 5, 0],
    rightUpperLeg: [5, 5, 0],
    leftLowerLeg: [10, 0, 0],
    rightLowerLeg: [10, 0, 0],
    leftUpperArm: [165, 10, 0],
    rightUpperArm: [165, 10, 0],
    leftLowerArm: [10, 0, 0],
    rightLowerArm: [10, 0, 0],
  },
};
