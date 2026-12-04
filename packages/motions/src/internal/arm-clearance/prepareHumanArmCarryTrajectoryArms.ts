import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

import { HUMAN_ARM_CLEARING_BESIDE } from "../../internal/arm-clearance/HUMAN_ARM_CLEARING_BESIDE";
import {
  preparePosedHumanArmClearance,
  prepareHumanArmClearanceBaseline,
  prepareFingeredHumanArmClearance,
  prepareClearedHumanArm,
} from "../../internal/arm-clearance/HumanArmClearance";
import { clearHumanLimbGoal } from "../limb-chain-placement/clearHumanLimbGoal";
import { prepareHumanArmClearing } from "../../internal/arm-clearance/prepareHumanArmClearing";
import { prepareSolveHumanArmClearingAt } from "../../internal/arm-clearance/prepareSolveHumanArmClearingAt";
import { prepareHumanArmAnglesAngles } from "../arm-placement/prepareHumanArmAnglesAngles";
import { prepareHumanArmChainBlend } from "../arm-trajectory/prepareHumanArmChainBlend";

/*
 * Build the arm trajectories from the exact goals and plan pose. With fixed input
 * the plans are compiled before return. Otherwise the readers are scoped to
 * one current carry evaluation.
 * Parameter body: The body.
 * Parameter sides: The carried arms, in their order.
 * Parameter fixed: Whether the plans are compiled before return.
 * Returns: The stage of the arms' held angles, the solved pose, the pose planned
 * on and the limb goals, which gives each arm's trajectory, of the carry's ratio.
 */
export function prepareHumanArmCarryTrajectoryArms(
  body: IAutoMovieMotionHumanBody,
  sides: readonly AutoMovieHumanSide[],
  fixed: boolean = false,
): (
  from: Partial<
    Record<AutoMovieHumanSide, IAutoMovieMotionHumanArmAngles.IAngles>
  >,
  solved: IAutoMoviePose,
  planning: IAutoMoviePose,
  limbs: IAutoMovieMotionHumanPosture["limbs"],
) => IHumanArmCarryTrajectoryArms {
  const posed: Record<
    AutoMovieHumanSide,
    ReturnType<typeof preparePosedHumanArmClearance>
  > = {
    left: preparePosedHumanArmClearance("left"),
    right: preparePosedHumanArmClearance("right"),
  };
  const carried: readonly ICarried[] = sides.map(
    (side: AutoMovieHumanSide): ICarried => ({
      side,
      angles: prepareHumanArmAnglesAngles(side),
      blend: prepareHumanArmChainBlend(body, side),
    }),
  );
  return (
    from: Partial<
      Record<AutoMovieHumanSide, IAutoMovieMotionHumanArmAngles.IAngles>
    >,
    solved: IAutoMoviePose,
    planning: IAutoMoviePose,
    limbs: IAutoMovieMotionHumanPosture["limbs"],
  ): IHumanArmCarryTrajectoryArms => {
    // Each carried arm at a ratio of the carry: the plain blend of its two
    // ends, and its trajectory, the blend kept clear. An arm's trajectory at a ratio
    // is solved in the pose every other carried arm has at that same ratio
    // (an earlier arm on its trajectory, a later one on its plain blend), so two
    // arms that travel together keep clear of each other as they are shown,
    // and a trajectory does not depend on the instant it is read at.
    const ends: readonly IEnds[] = carried.map((arm: ICarried): IEnds => {
      const left: boolean = arm.side === "left";
      const held: IAutoMovieMotionHumanArmAngles.IAngles = (
        left ? from.left : from.right
      )!;
      const goal: IAutoMovieMotionHumanArmAngles.IAngles = arm.angles(solved);
      const limb: IAutoMovieHumanLimbGoal | undefined = left
        ? limbs.leftArm
        : limbs.rightArm;
      return {
        side: arm.side,
        blend: arm.blend,
        held,
        aimed: planning === solved ? goal : arm.angles(planning),
        plain: arm.blend(held, goal),
        others: limb === undefined ? [] : clearHumanLimbGoal(limb),
      };
    });
    const trajectories: Arm[] = [];
    ends.forEach((arm: IEnds, i: number): void => {
      // An earlier arm is on its trajectory, a later one on its plain blend,
      // so no two trajectories wait on each other.
      const beside: readonly IBeside[] = ends.flatMap(
        (other: IEnds, j: number): IBeside[] =>
          j === i
            ? []
            : [
                {
                  posed: posed[other.side],
                  read: j < i ? trajectories[j]! : other.plain,
                },
              ],
      );
      trajectories.push(
        prepareTrajectory(
          body,
          arm,
          (ratio: number): IAutoMoviePose =>
            beside.reduce(
              (pose: IAutoMoviePose, { posed, read }: IBeside): IAutoMoviePose =>
                posed(pose, read(ratio)),
              planning,
            ),
          planning === solved ? arm.plain : arm.blend(arm.held, arm.aimed),
          fixed,
        ),
      );
    });
    const out: IHumanArmCarryTrajectoryArms = {
      left: undefined,
      right: undefined,
    };
    ends.forEach(({ side }: IEnds, i: number): void => {
      if (side === "left") out.left = trajectories[i]!;
      else out.right = trajectories[i]!;
    });
    return out;
  };
}

/*
 * One carried arm's trajectory, its blend kept clear.
 */
function prepareTrajectory(
  body: IAutoMovieMotionHumanBody,
  { side, held, aimed, plain, others }: IEnds,
  pose: (ratio: number) => IAutoMoviePose,
  planned: Arm,
  fixed: boolean,
): Arm {
  // Each of the room's two readings keeps the ratio's blend of its own
  // two ends: the depth an end's upper arm lies in the chest is not
  // room for the forearm on the way.
  const baseline: ReturnType<typeof prepareHumanArmClearanceBaseline> =
    prepareHumanArmClearanceBaseline(body, side, others);
  const fingering: ReturnType<typeof prepareFingeredHumanArmClearance> =
    prepareFingeredHumanArmClearance(side);
  const left: IAutoMovieMotionHumanArmClearance.IBaseline = baseline(
    held.fingers === undefined ? pose(0) : fingering(pose(0), held.fingers),
    held,
  );
  const reached: IAutoMovieMotionHumanArmClearance.IBaseline = baseline(
    pose(1),
    aimed,
  );
  const fingered: ReturnType<typeof prepareFingers> = prepareFingers(
    fingering,
    held.fingers,
    aimed.fingers,
  );
  const cleared: ReturnType<
    ReturnType<typeof prepareClearedHumanArm>
  > = prepareClearedHumanArm(body, side, others)(0);
  // Between two arms that clear the body the blended one may not, so its
  // elbow is let out by as much as the forearm lacks; each end keeps the
  // room it holds, so the carry leaves and joins them without a step.
  // The turn is one trajectory over the carry (`HumanArmClearing.trajectory`),
  // so two neighbouring instants read neighbouring arms.
  function clear(
    arm: IAutoMovieMotionHumanArmClearance.IArm,
    ratio: number,
  ): IAutoMovieMotionHumanArmClearance.IArm {
    // The fingers as the carry shows them at the key, on their way from
    // the held shape to the place's, so the room read is the room of
    // the hand that is drawn.
    return cleared(fingered(pose(ratio), ratio), arm, {
      forearm: beside(left.forearm, reached.forearm, ratio),
      segments: beside(left.segments, reached.segments, ratio),
    });
  }
  return fixed
    ? prepareHumanArmClearing({ plain, planned, clear })
    : prepareSolveHumanArmClearingAt({ plain, planned, clear });
}

/*
 * A room's blend between a carry's two ends. Beside the arrival a key may keep
 * at least the arrival's own room, so the place's contact is never read as room
 * to clear.
 */
function beside(from: number, to: number, ratio: number): number {
  return ratio > HUMAN_ARM_CLEARING_BESIDE
    ? Math.max(from * (1 - ratio) + to * ratio, to)
    : from * (1 - ratio) + to * ratio;
}

/*
 * Each carried arm's trajectory; none for an arm not carried.
 */
interface IHumanArmCarryTrajectoryArms {
  left: Arm | undefined;
  right: Arm | undefined;
}

/*
 * One carried arm's readers of the body alone.
 */
interface ICarried {
  side: AutoMovieHumanSide;
  angles: ReturnType<typeof prepareHumanArmAnglesAngles>;
  blend: ReturnType<typeof prepareHumanArmChainBlend>;
}

/*
 * One carried arm's two ends, its plain blend between them and the solids its
 * goal clears.
 */
interface IEnds {
  side: AutoMovieHumanSide;
  blend: ReturnType<typeof prepareHumanArmChainBlend>;
  held: IAutoMovieMotionHumanArmAngles.IAngles;
  aimed: IAutoMovieMotionHumanArmAngles.IAngles;
  plain: Arm;
  others: readonly IAutoMovieMotionHumanColliders.IPlaced[];
}

/*
 * Another carried arm as a trajectory reads it.
 */
interface IBeside {
  posed: ReturnType<typeof preparePosedHumanArmClearance>;
  read: Arm;
}

/*
 * An arm's blended joint triples at the carry's ratio.
 */
type Arm = (ratio: number) => IAutoMovieMotionHumanArmClearance.IArm;

/*
 * A hand's finger angles at an end of the carry.
 */
type Fingers = IAutoMovieMotionHumanArmAngles.IAngles["fingers"];

/*
 * A pose with one hand's fingers at a ratio of their way from the held shape to
 * the arrival's, each angle blended by the ratio as the carry shapes them; the
 * pose unchanged where either shape is not known.
 */
function prepareFingers(
  fingering: ReturnType<typeof prepareFingeredHumanArmClearance>,
  from: Fingers,
  to: Fingers,
): (pose: IAutoMoviePose, ratio: number) => IAutoMoviePose {
  if (from === undefined || to === undefined)
    return (pose: IAutoMoviePose): IAutoMoviePose => pose;
  const bones: IFinger[] = [];
  for (const bone of Object.keys(to) as AutoMovieHumanoidBone[]) {
    const a: Triple | undefined = from[bone];
    const b: Triple | undefined = to[bone];
    if (a === undefined || b === undefined) continue;
    bones.push({ bone, a, d: [b[0] - a[0], b[1] - a[1], b[2] - a[2]] });
  }
  return (pose: IAutoMoviePose, ratio: number): IAutoMoviePose => {
    const blended: Partial<Record<AutoMovieHumanoidBone, Triple>> = {};
    for (const { bone, a, d } of bones)
      blended[bone] = [
        a[0] + d[0] * ratio,
        a[1] + d[1] * ratio,
        a[2] + d[2] * ratio,
      ];
    return fingering(pose, blended);
  };
}

/*
 * One finger joint's held angles and their way to the arrival's.
 */
interface IFinger {
  bone: AutoMovieHumanoidBone;
  a: Triple;
  d: Triple;
}

/*
 * One joint's clinical angles, degrees.
 */
type Triple = readonly [number, number, number];
