import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { HumanArmClearance } from "../../posture/internal/HumanArmClearance";
import type { HumanArmTrajectory } from "../../posture/internal/HumanArmTrajectory";
import { HumanArmTrajectoryModel } from "../../posture/internal/HumanArmTrajectoryModel";
import { clearHumanLimbGoal } from "../../posture/internal/humanLimbGoalClear";
import { isHumanArmAlone } from "../../posture/internal/isHumanArmAlone";
import { poseBones } from "../../posture/internal/poseBones";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { humanArmAnglesAngles } from "./AutoMovieMotionHumanArmAngles";
import { humanLimbGoalWorld } from "../../posture/internal/humanLimbGoalWorld";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../posture/internal/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import { readHumanPoseResolution } from "../../posture/internal/readHumanPoseResolution";
import { fitHumanLimb } from "../../posture/internal/fitHumanLimb";
import { blendHumanJointBetween } from "../../posture/internal/blendHumanJoint";
import { humanTimingAimed } from "./humanTimingAimed";

/*
 * Physical observations used by arm planning and target feedback: travel
 * duration, perceived goals and rigid contact sites on the actual body.
 */

/*
 * The time a reach on the joint-space blend from one arm to another takes:
 * its wrist's arc timed as a reach-to-grasp to a point by the two-factor
 * movement-time model (McIntosh, Mon-Williams and Tresilian 2018,
 * `humanTimingAimed`). The arm planner paces the reach by the
 * peak that timing gives its straight trajectory (Flash and Hogan 1985's
 * minimum-jerk peak, `HumanArmTrajectoryModel.UNIT`), so a detour takes
 * proportionally longer.
 * Parameter body: The body.
 * Parameter posture: The posture the arm moves in.
 * Parameter side: The arm.
 * Parameter from: The arm at the start.
 * Parameter to: The arm at the end.
 * Parameter source: Optional exact FK source borrowed from this same synchronous
 * unchanged-body plan.
 * Parameter projection: Optional genuine same-body ROM metadata borrowed by the
 * actual raw-base solve.
 * Returns: Seconds.
 */
export function humanArmObservationReaching(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  side: AutoMovieHumanSide,
  from: IAutoMovieMotionHumanArmClearance.IArm,
  to: IAutoMovieMotionHumanArmClearance.IArm,
  source?: IAutoMoviePoseResolution.ISource,
  projection?: IAutoMovieMotionHumanPosture.Projection | undefined,
): number {
  const resolution: IAutoMoviePoseResolution.Getter =
    prepareHumanPoseResolution(source);
  const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...posture.limbs };
  delete limbs[`${side}Arm`];
  const base: IAutoMoviePose = resolveHumanPosture(body, {
      ...posture,
      limbs,
    }, undefined, undefined, resolution).pose;
  return humanArmObservationReachingPose(body, base, side, from, to, resolution);
}

/*
 * Measure the original blended-arm reach duration on an actual solved base. A
 * planner that already resolved its only planned arm's removed-goal base may
 * use that same complete pose instead of resolving it again.
 * Parameter body: The unchanged body whose rig admits every probe sample.
 * Parameter base: The actual canonical base pose; the measured arm's three joints
 * are replaced by each blend sample, while its fingers and ancestors remain
 * this base's.
 * Parameter side: The measured arm.
 * Parameter from: The original starting arm rotations.
 * Parameter to: The original ending arm rotations.
 * Parameter source: Optional exact FK source borrowed only until this measurement
 * returns or throws.
 * Parameter maximumSpeed: Optional elbow and wrist travel limit in metres per
 * second over minimum-jerk progress.
 * Returns: The transport time in seconds.
 */
export function humanArmObservationReachingPose(
  body: IAutoMovieMotionHumanBody,
  base: IAutoMoviePose,
  side: AutoMovieHumanSide,
  from: IAutoMovieMotionHumanArmClearance.IArm,
  to: IAutoMovieMotionHumanArmClearance.IArm,
  source?: IAutoMoviePoseResolution.ISource,
  maximumSpeed?: number,
): number {
  // The wrist's travel timed as a reach-to-grasp to a point (McIntosh,
  // Mon-Williams and Tresilian 2018, `humanTimingAimed`);
  // the longest arc is the planner's to pace by (`longest`).
  const rate = maximumSpeed === undefined ? undefined : { peak: 0 };
  const wrist: number = humanArmObservationArcs(body, base, side, from, to, source, rate)[1]!;
  const aimed: number = humanTimingAimed(wrist, 0);
  return maximumSpeed === undefined
    ? aimed
    : Math.max(aimed, rate!.peak / maximumSpeed);
}

/*
 * The longest of the elbow's, the wrist's and the middle fingertip's arcs on
 * the joint-space blend from one arm to another, read on an actual solved
 * base as `reachingPose` reads them.
 * Parameter body: The unchanged body whose rig admits every probe sample.
 * Parameter base: The actual canonical base pose.
 * Parameter side: The measured arm.
 * Parameter from: The starting arm rotations.
 * Parameter to: The ending arm rotations.
 * Parameter source: Optional exact FK source borrowed only until this measurement
 * returns or throws.
 * Returns: Metres.
 */
export function humanArmObservationLongest(
  body: IAutoMovieMotionHumanBody,
  base: IAutoMoviePose,
  side: AutoMovieHumanSide,
  from: IAutoMovieMotionHumanArmClearance.IArm,
  to: IAutoMovieMotionHumanArmClearance.IArm,
  source?: IAutoMoviePoseResolution.ISource,
): number {
  return Math.max(...humanArmObservationArcs(body, base, side, from, to, source));
}

/*
 * reaching from an arm at rest to the arm a posture's solve fits for a
 * goal, with the posture's pose without that arm resolved once for both: the
 * base the arcs are measured on and, where the arm is the last limb the solve
 * fits and fits alone (`isHumanArmAlone`), the pose the goal's arm is fitted
 * on.
 * Parameter body: The body.
 * Parameter posture: The posture the arm moves in; its own goal for this arm is
 * not read.
 * Parameter side: The arm.
 * Parameter from: The arm at the start.
 * Parameter goal: The arm's goal at the end, world or attached.
 * Parameter maximumSpeed: Optional elbow and wrist travel limit in metres per
 * second during transport.
 * Returns: Seconds.
 */
export function humanArmObservationReachingGoal(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  side: AutoMovieHumanSide,
  from: IAutoMovieMotionHumanArmClearance.IArm,
  goal: IAutoMovieHumanLimbGoal,
  maximumSpeed?: number,
): number {
  const resolution: IAutoMoviePoseResolution.Getter =
    prepareHumanPoseResolution();
  const limb: "leftArm" | "rightArm" = `${side}Arm`;
  const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...posture.limbs };
  delete limbs[limb];
  const base: IAutoMoviePose = resolveHumanPosture(
    body,
    {
      ...posture,
      limbs,
    },
    undefined,
    undefined,
    resolution,
  ).pose;
  const fitted: IAutoMoviePose = isHumanArmAlone(posture.limbs, side)
    ? fitHumanLimb(
        body,
        base,
        limb,
        goal,
        ["left", "right"],
        undefined,
        undefined,
        resolution,
      ).pose
    : resolveHumanPosture(
        body,
        {
          ...posture,
          limbs: { ...posture.limbs, [limb]: goal },
        },
        undefined,
        undefined,
        resolution,
      ).pose;
  return humanArmObservationReachingPose(
    body,
    base,
    side,
    from,
    humanArmAnglesAngles(fitted, side),
    resolution,
    maximumSpeed,
  );
}

/*
 * How far a planned arm's goal has moved at a second of its hold since the
 * plan perceived it: the site the goal puts the hand on now (a person one
 * frame behind), less the site the plan used for that second, both on the
 * pose at the second. Zero wherever the goal has not moved since the plan.
 * Parameter body: The body.
 * Parameter carry: The arm.
 * Parameter posture: The posture so far at the second.
 * Parameter seconds: The second, on the hold.
 * Parameter source: Optional same-body FK metadata borrowed through the solve and
 * both goal callbacks.
 * Parameter projection: Optional genuine same-body ROM metadata borrowed through
 * the solve and goal callbacks.
 * Returns: The sites' difference, metres, the contact in the hand's frame,
 * and the base the arm is read against.
 */
export function humanArmObservationMoved(
  body: IAutoMovieMotionHumanBody,
  carry: IAutoMovieMotionHumanArmPlanned.IPlanned,
  posture: IAutoMovieMotionHumanPosture,
  seconds: number,
  source?: IAutoMoviePoseResolution.ISource,
  projection?: IAutoMovieMotionHumanPosture.Projection | undefined,
): IHumanArmObservationMoved {
  const resolution: IAutoMoviePoseResolution.Getter =
    prepareHumanPoseResolution(source);
  const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...posture.limbs };
  delete limbs[`${carry.side}Arm`];
  const pose: IAutoMoviePose = resolveHumanPosture(body, {
      ...posture,
      limbs,
    }, undefined, undefined, resolution).pose;
  const goal: IAutoMovieHumanLimbGoal = carry.goal(
    posture,
    seconds,
    resolution,
    projection,
  );
  const now: HumanArmTrajectoryModel.ISite = humanArmObservationSite(
    body,
    pose,
    carry,
    goal,
    resolution,
  );
  const then: HumanArmTrajectoryModel.ISite = humanArmObservationSite(
    body,
    pose,
    carry,
    humanArmObservationAim(carry, posture, seconds, resolution, projection),
    resolution,
  );
  return {
    error: AutoMovieEngineVector3.subtract(now.point, then.point),
    contact: now.contact,
    base: {
      pose,
      others: [...clearHumanLimbGoal(goal), ...(goal.rests ?? [])],
      ...(goal.rests === undefined || goal.rests.length === 0
        ? {}
        : { rests: goal.rests }),
    },
  };
}
/*
 * Read the goal as the action plan perceives it at this local second.
 */
export function humanArmObservationAim(
  carry: IAutoMovieMotionHumanArmPlanned.IPlanned,
  posture: IAutoMovieMotionHumanPosture,
  seconds: number,
  source?: IAutoMoviePoseResolution.ISource,
  projection?: IAutoMovieMotionHumanPosture.Projection | undefined,
): IAutoMovieHumanLimbGoal {
  return (carry.perceived ?? carry.goal)(
    posture,
    seconds,
    source,
    projection,
  );
}

/*
 * What of an arm's carry its site reads: the side, the skin distance the hand
 * keeps and the contact disc.
 */
export type IHumanArmObservationSited = Pick<IAutoMovieMotionHumanArmPlanned.IPlanned, "side" | "skinDistance" | "disc">;

/*
 * Convert an arm goal to its physical contact site on the actual pose.
 */
export function humanArmObservationSite(
  body: IAutoMovieMotionHumanBody,
  pose: IAutoMoviePose,
  carry: IHumanArmObservationSited,
  goal: IAutoMovieHumanLimbGoal,
  source?: IAutoMoviePoseResolution.ISource,
): HumanArmTrajectoryModel.ISite {
  const world: IAutoMovieHumanLimbGoal = humanLimbGoalWorld(
    body,
    pose,
    `${carry.side}Arm`,
    goal,
    source === undefined || goal.on === undefined
      ? undefined
      : (): Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =>
          poseBones(
            body,
            pose,
            readHumanPoseResolution(source),
            new Set<AutoMovieHumanoidBone>([goal.on!]),
          ),
  );
  return {
    point:
      world.contact === undefined
        ? world.point
        : AutoMovieEngineVector3.add(
            world.point,
            AutoMovieEngineQuaternion.rotateVector(
              world.rotation ?? AutoMovieEngineQuaternion.identity(),
              world.contact,
            ),
          ),
    contact: world.contact ?? { x: 0, y: 0, z: 0 },
    ...(world.limits === undefined ? {} : { limits: world.limits }),
    ...(carry.skinDistance === undefined
      ? {}
      : { skinDistance: carry.skinDistance }),
    // A touch is met exactly: its site has no region
    // (`IAutoMovieHumanLimbGoal.touch`).
    disc:
      goal.touch === true
        ? 0
        : (carry.disc ?? AutoMovieEngineFilmTolerance.SELF),
    ...(world.rotation === undefined ? {} : { rotation: world.rotation }),
    ...(goal.touch === true ? { touch: true as const } : {}),
    ...(goal.freedom === undefined ? {} : { freedom: goal.freedom }),
  };
}

/*
 * A contact site that moved since the plan perceived it.
 */
export interface IHumanArmObservationMoved {
  error: IAutoMovieVector3;
  contact: IAutoMovieVector3;
  base: HumanArmTrajectory.IProblem["bases"][number];
}

/*
 * The chords an arc of the blend is measured on: a probe at most `R` from the
 * shoulder, the farthest probe's distance from it on the straight rest arm,
 * turning at most half a turn traces at most `πR`, and `N` equal chords of it
 * fall short by at most `π³R / (24 N²)`; that shortfall is held within the
 * trajectory model's tolerance (a millimetre), so `N = ⌈π √(πR / (24 ·
 * tol))⌉`.
 */
function humanArmObservationArcSamples(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  probes: readonly AutoMovieHumanoidBone[],
): number {
  const shoulder: IAutoMovieVector3 = body.rest.get(`${side}UpperArm`)!;
  const reach: number = Math.max(
    ...probes.map((bone: AutoMovieHumanoidBone): number =>
      AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(body.rest.get(bone)!, shoulder),
      ),
    ),
  );
  const tolerance: number = HUMAN_ARM_TRAJECTORY_TOLERANCE / 1000;
  return Math.ceil(Math.PI * Math.sqrt((Math.PI * reach) / (24 * tolerance)));
}

/*
 * The elbow's, the wrist's and the middle fingertip's arcs on the joint-space
 * blend from one arm to another, metres, on an actual solved base
 * (`reachingPose`, `longest`).
 */
function humanArmObservationArcs(
  body: IAutoMovieMotionHumanBody,
  base: IAutoMoviePose,
  side: AutoMovieHumanSide,
  from: IAutoMovieMotionHumanArmClearance.IArm,
  to: IAutoMovieMotionHumanArmClearance.IArm,
  source?: IAutoMoviePoseResolution.ISource,
  rate?: IHumanArmObservationArcsRate,
): number[] {
  const probes: readonly AutoMovieHumanoidBone[] = [
    `${side}LowerArm`,
    `${side}Hand`,
    `${side}MiddleDistal`,
  ];
  // Keep the rig's output indices and ancestor demand fixed across the chords.
  const read: IHumanPoseBones = preparePoseBones(
    body,
    new Set(probes),
  );
  const resolution: IAutoMoviePoseResolution.Getter =
    prepareHumanPoseResolution(source);
  const upper: (share: number) => readonly [number, number, number] =
    blendHumanJointBetween(body, `${side}UpperArm`, from.upper, to.upper);
  const lower: (share: number) => readonly [number, number, number] =
    blendHumanJointBetween(body, `${side}LowerArm`, from.lower, to.lower);
  const hand: (share: number) => readonly [number, number, number] =
    blendHumanJointBetween(body, `${side}Hand`, from.hand, to.hand);
  function points(w: number): IAutoMovieVector3[] {
    const arm: IAutoMovieMotionHumanArmClearance.IArm = {
      upper: upper(w),
      lower: lower(w),
      hand: hand(w),
    };
    const bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = read(
      HumanArmClearance.posed(base, side, arm),
      resolution(),
    );
    return probes.map(
      (bone: AutoMovieHumanoidBone): IAutoMovieVector3 =>
        bones.get(bone)!.worldPosition,
    );
  }
  const length: number[] = [0, 0, 0];
  const samples: number = humanArmObservationArcSamples(body, side, probes);
  let last: IAutoMovieVector3[] = points(0);
  for (let i: number = 1; i <= samples; ++i) {
    const time: number = i / samples;
    const next: IAutoMovieVector3[] = points(
      rate === undefined
        ? time
        : AutoMovieEngineMotionSampling.minimumJerkShare(time),
    );
    next.forEach((p: IAutoMovieVector3, j: number): void => {
      const distance: number = AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(p, last[j]!),
      );
      length[j]! += distance;
      if (rate !== undefined && j < 2)
        rate.peak = Math.max(rate.peak, distance * samples);
    });
    last = next;
  }
  return length;
}

interface IHumanArmObservationArcsRate {
  peak: number;
}
