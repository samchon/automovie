import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { HumanArmClearance } from "../../posture/internal/HumanArmClearance";
import { clearHumanLimbGoal } from "../../posture/internal/humanLimbGoalClear";
import { humanArmAnglesAngles } from "./AutoMovieMotionHumanArmAngles";
import { blendHumanJointBetween } from "../../posture/internal/blendHumanJointBetween";
import { HUMAN_ARM_CLEARING_BESIDE } from "../../posture/internal/HUMAN_ARM_CLEARING_BESIDE";
import { prepareHumanArmClearing } from "../../posture/internal/prepareHumanArmClearing";
import { solveHumanArmClearingAt } from "../../posture/internal/solveHumanArmClearingAt";

/*
 * Build the arm trajectories from the exact goals and plan pose. With fixed input
 * the plans are compiled before return. Otherwise the readers are scoped to
 * one current carry evaluation.
 */
export function humanArmCarryTrajectoryArms(
  body: IAutoMovieMotionHumanBody,
  sides: readonly AutoMovieHumanSide[],
  from: Partial<
    Record<AutoMovieHumanSide, IAutoMovieMotionHumanArmAngles.IAngles>
  >,
  solved: IAutoMoviePose,
  planning: IAutoMoviePose,
  limbs: IAutoMovieMotionHumanPosture["limbs"],
  resolution: IAutoMoviePoseResolution.Getter,
  fixed: boolean = false,
): Partial<Record<AutoMovieHumanSide, Arm>> {
  // Each carried arm at a share of the carry: the plain blend of its two
  // ends, and its trajectory, the blend kept clear. An arm's trajectory at a share
  // is solved in the pose every other carried arm has at that same share
  // (an earlier arm on its trajectory, a later one on its plain blend), so two
  // arms that travel together keep clear of each other as they are shown,
  // and a trajectory does not depend on the instant it is read at.

  const plains: Partial<Record<AutoMovieHumanSide, Arm>> = {};
  const trajectories: Partial<Record<AutoMovieHumanSide, Arm>> = {};
  for (const side of sides)
    plains[side] = blendedArm(
      body,
      side,
      from[side]!,
      humanArmAnglesAngles(solved, side),
    );
  for (const side of sides) {
    const held: IAutoMovieMotionHumanArmAngles.IAngles = from[side]!;
    const goal: IAutoMovieMotionHumanArmAngles.IAngles =
      humanArmAnglesAngles(solved, side);
    const plain: Arm = plains[side]!;
    const aimed: IAutoMovieMotionHumanArmAngles.IAngles =
      planning === solved
        ? goal
        : humanArmAnglesAngles(planning, side);
    const plan: Arm =
      planning === solved ? plain : blendedArm(body, side, held, aimed);
    const others: readonly IAutoMovieMotionHumanColliders.IPlaced[] =
      limbs[`${side}Arm`] === undefined
        ? []
        : clearHumanLimbGoal(limbs[`${side}Arm`]!);
    function pose(share: number): IAutoMoviePose {
      // An earlier arm is on its trajectory, a later one on its plain blend,
      // so no two trajectories wait on each other.
      return sides
        .filter((other: AutoMovieHumanSide): boolean => other !== side)
        .reduce(
          (at: IAutoMoviePose, other: AutoMovieHumanSide): IAutoMoviePose =>
            HumanArmClearance.posed(
              at,
              other,
              (sides.indexOf(other) < sides.indexOf(side)
                ? trajectories[other]!
                : plains[other]!)(share),
            ),
          planning,
        );
    }
    // Each of the room's two readings keeps the share's blend of its own
    // two ends: the depth an end's upper arm lies in the chest is not
    // room for the forearm on the way.
    function reading(
      of: IAutoMovieMotionHumanArmClearance.IArm,
      share: number,
      fingers?: IAutoMovieMotionHumanArmAngles.IAngles["fingers"],
    ): IAutoMovieMotionHumanArmClearance.IBaseline {
      return HumanArmClearance.baseline(
        body,
        fingers === undefined
          ? pose(share)
          : HumanArmClearance.fingered(pose(share), side, fingers),
        side,
        of,
        others,
        resolution(),
      );
    }
    const ends: readonly [
      IAutoMovieMotionHumanArmClearance.IBaseline,
      IAutoMovieMotionHumanArmClearance.IBaseline,
    ] = [reading(held, 0, held.fingers), reading(aimed, 1)];
    // Between two arms that clear the body the blended one may not, so its
    // elbow is let out by as much as the forearm lacks; each end keeps the
    // room it holds, so the carry leaves and joins them without a step.
    // The turn is one trajectory over the carry (`HumanArmClearing.trajectory`),
    // so two neighbouring instants read neighbouring arms.
    function clear(
      of: IAutoMovieMotionHumanArmClearance.IArm,
      key: number,
    ): IAutoMovieMotionHumanArmClearance.IArm {
      // Beside the arrival a key may keep at least the arrival's own room,
      // so the place's contact is never read as room to clear.
      function beside(from: number, to: number): number {
        return key > HUMAN_ARM_CLEARING_BESIDE
          ? Math.max(from * (1 - key) + to * key, to)
          : from * (1 - key) + to * key;
      }
      // The fingers as the carry shows them at the key, on their way from
      // the held shape to the place's, so the room read is the room of
      // the hand that is drawn.
      return HumanArmClearance.cleared(
        body,
        fingersAt(pose(key), side, held.fingers, aimed.fingers, key),
        side,
        of,
        0,
        others,
        {
          forearm: beside(ends[0].forearm, ends[1].forearm),
          segments: beside(ends[0].segments, ends[1].segments),
        },
        resolution,
      );
    }
    trajectories[side] = fixed
      ? prepareHumanArmClearing({ plain, planned: plan, clear })
      : (share: number): IAutoMovieMotionHumanArmClearance.IArm =>
          solveHumanArmClearingAt({ plain, planned: plan, clear, share });
  }
  return trajectories;
}

/*
 * An arm's plain blend between its held angles and another pose's.
 */
function blendedArm(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  held: IAutoMovieMotionHumanArmAngles.IAngles,
  to: IAutoMovieMotionHumanArmAngles.IAngles,
): Arm {
  const upper: (share: number) => readonly [number, number, number] =
    blendHumanJointBetween(body, `${side}UpperArm`, held.upper, to.upper);
  const lower: (share: number) => readonly [number, number, number] =
    blendHumanJointBetween(body, `${side}LowerArm`, held.lower, to.lower);
  const hand: (share: number) => readonly [number, number, number] =
    blendHumanJointBetween(body, `${side}Hand`, held.hand, to.hand);
  return (share: number): IAutoMovieMotionHumanArmClearance.IArm => ({
    upper: upper(share),
    lower: lower(share),
    hand: hand(share),
  });
}

/*
 * An arm's blended joint triples at a unitless share.
 */
type Arm = (share: number) => IAutoMovieMotionHumanArmClearance.IArm;

/*
 * A hand's finger angles at a share of the carry, read on a pose.
 */
type Fingers = IAutoMovieMotionHumanArmAngles.IAngles["fingers"];

/*
 * A pose with one hand's fingers at a share of their way from the held shape to
 * the arrival's, each angle blended by the share as the carry shapes them; the
 * pose unchanged where either shape is not known.
 */
function fingersAt(
  pose: IAutoMoviePose,
  side: AutoMovieHumanSide,
  from: Fingers,
  to: Fingers,
  share: number,
): IAutoMoviePose {
  if (from === undefined || to === undefined) return pose;
  const blended: Partial<Record<AutoMovieHumanoidBone, Triple>> = {};
  for (const bone of Object.keys(to) as AutoMovieHumanoidBone[]) {
    const a: Triple | undefined = from[bone];
    const b: Triple | undefined = to[bone];
    if (a === undefined || b === undefined) continue;
    blended[bone] = [
      a[0] + (b[0] - a[0]) * share,
      a[1] + (b[1] - a[1]) * share,
      a[2] + (b[2] - a[2]) * share,
    ];
  }
  return HumanArmClearance.fingered(pose, side, blended);
}

/*
 * One joint's clinical angles, degrees.
 */
type Triple = readonly [number, number, number];
