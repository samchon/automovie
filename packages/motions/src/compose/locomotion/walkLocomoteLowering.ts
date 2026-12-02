import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanWalkFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_ARM_TRAJECTORY_STEP } from "../internal/HUMAN_ARM_TRAJECTORY_STEP";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../posture/internal/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import { prepareHumanSampledTracks } from "../../posture/internal/prepareHumanSampledTrajectory";
import { prepareWalkReachGround } from "./walkReachGround";
import { prepareWalkReachPelvis } from "./walkReach";
import type { IWalkLocomoteSwingsSwing } from "./walkLocomoteSwings";
import type { IWalkLocomoteGroundContext } from "./walkLocomoteGround";
import type { IWalkReachGround } from "./walkReach";
import { WALK_DESCENT_START } from "./walkDescent";
import { WALK_LEG_ROCKER } from "./walkLeg";

/*
 * A stepping gait's root lowering solved in preparation: the lowering that asks
 * for itself (`walkReachGround`) is the one quantity a read would search for,
 * so it is solved exactly at knots AutoKnots places (Vitenti et al. 2024,
 * arXiv:2412.13423; `prepareHumanSampledTrajectory`) with every swing's toe-off and
 * heel strike, where the stances it stands on change, a knot, and read between
 * those knots from a knot trajectory (`prepareHumanKnotTrajectory`, a minimum-jerk path
 * after Flash and Hogan 1985, J. Neurosci. 5(7):1688), no stretch knotted finer
 * than the display's frame grid (`HUMAN_ARM_TRAJECTORY_STEP`). A read
 * then places the stances under the lowered hips with no root search.
 */

/*
 * The lowering's tolerance, metres: the limb solver's place tolerance
 * (`HUMAN_ARM_TRAJECTORY_TOLERANCE`, a millimetre) the legs reach their
 * plants to.
 */
export const WALK_LOCOMOTE_LOWERING_TOLERANCE: number = HUMAN_ARM_TRAJECTORY_TOLERANCE / 1000;

/*
 * Each foot's rocker hand-overs, seconds (`walkStepFoot.rockers`).
 */
type IRockers = Readonly<Record<AutoMovieHumanSide, readonly number[]>>;

/*
 * The two scheduled feet at an action second.
 */
type Feet = Record<
  AutoMovieHumanSide,
  IAutoMovieMotionHumanWalkFoot.IScheduled
>;

/*
 * The pelvis's three joint angles at an action second, degrees.
 */
type Hips = readonly [number, number, number];

/*
 * The stance pitch's tolerance on a foot of a length, degrees: the turn that
 * moves the foot's far end by the lowering's millimetre (`TOLERANCE`), the
 * resolution the contact verdicts read.
 * Parameter foot: The foot's length, metres.
 * Returns: The tolerance, degrees.
 */
export function walkLocomoteLoweringPitchTolerance(foot: number): number {
  return (WALK_LOCOMOTE_LOWERING_TOLERANCE / foot) * (180 / Math.PI);
}

/*
 * The contact events of a walk's swings: every toe-off and heel strike.
 * Parameter swings: The swings.
 * Returns: Their toe-offs and heel strikes.
 */
export function walkLocomoteLoweringMarks(
  swings: readonly IWalkLocomoteSwingsSwing[],
): number[] {
  return swings.flatMap((s: IWalkLocomoteSwingsSwing): number[] => [
    s.off,
    s.on,
  ]);
}

/*
 * Prepare a lowering's knot trajectory, every toe-off, heel strike and stance
 * rocker's hand-over a knot it passes: the stances' pitches turn fastest
 * between those hand-overs, and the lowering the legs ask follows them.
 * Parameter end: The take's last second.
 * Parameter swings: Every swing of the plan.
 * Parameter rockers: Each foot's rocker hand-overs, seconds
 * (`walkStepFoot.rockers`); none when absent.
 * Each foot's pitch is split where its own pivot changes: a pitch carried
 * past the heel rocker's end would turn the foot about its ball and sink the
 * heel. Each track keeps its own tolerance and uses the same exact ground at
 * shared contact seconds.
 */
export function prepareWalkLocomoteLowering(
  end: number,
  swings: readonly IWalkLocomoteSwingsSwing[],
  rockers: IRockers | undefined,
  foot: number,
  exact: (t: number) => ILowered,
): {
  root: (t: number) => number[];
  pitches: (t: number) => Record<AutoMovieHumanSide, number>;
} {
  const base = { start: 0, end, step: HUMAN_ARM_TRAJECTORY_STEP };
  const marks: readonly number[] = walkLocomoteLoweringMarks(swings);
  const [root, left, right] = prepareHumanSampledTracks<ILowered>(
    [
      {
        ...base,
        marks: [...marks, ...(rockers?.left ?? []), ...(rockers?.right ?? [])],
        tolerance: { kind: "absolute", absolute: WALK_LOCOMOTE_LOWERING_TOLERANCE },
        value: ({ lowering }) => [lowering],
      },
      ...(["left", "right"] as const).map((side) => ({
        ...base,
        marks,
        breaks: [
          ...walkLocomoteLoweringMarks(swings.filter((s) => s.side === side)),
          ...(rockers?.[side] ?? []),
        ],
        tolerance: {
          kind: "absolute" as const,
          absolute: walkLocomoteLoweringPitchTolerance(foot),
        },
        value: ({ pitch }: ILowered) => [pitch(side)],
      })),
    ],
    exact,
  );
  return {
    root: root!,
    pitches: (t) => ({ left: left!(t)[0]!, right: right!(t)[0]! }),
  };
}

interface ILowered {
  lowering: number;
  pitch(side: AutoMovieHumanSide): number;
}

/*
 * A walk's pelvis at a second under its prepared lowering: the stances placed
 * under the lowered hips, a swinging foot's claim kept only as the mark that
 * it bears no stance.
 * Parameter context: What the settling reads of the walk's plan.
 * Returns: The settled pelvis and feet, read at the action second, the scheduled
 * feet there, how much the body is walking there, the pelvis's joint angles
 * there, the prepared lowering, metres, and each foot's prepared stance pitch,
 * degrees.
 */
export function prepareWalkLocomoteLoweringPlaced(
  context: IWalkLocomoteGroundContext,
  pelvis: ReturnType<typeof prepareWalkReachPelvis>,
  ground: ReturnType<typeof prepareWalkReachGround>,
): (
  t: number,
  feet: Feet,
  amount: number,
  hips: Hips,
  drop: number,
  pitches: Readonly<Record<AutoMovieHumanSide, number>>,
  film?: number,
) => IWalkReachGround {
  const flies: boolean = context.gait.swing > 1;
  // A swinging foot bears no stance; its claim's value is not read under a
  // prepared lowering.
  function swings({ swing }: Feet[AutoMovieHumanSide]): boolean {
    return swing !== undefined && (flies || swing.u >= WALK_DESCENT_START);
  }
  return (
    t: number,
    feet: Feet,
    amount: number,
    hips: Hips,
    drop: number,
    pitches: Readonly<Record<AutoMovieHumanSide, number>>,
    film?: number,
  ): IWalkReachGround => {
    const root: IAutoMovieVector3 = context.root(t, film);
    return ground(
      root,
      pelvis(root, context.steps.yaw(t), hips, feet),
      feet,
      {
        ...(swings(feet.left) ? { left: 0 } : {}),
        ...(swings(feet.right) ? { right: 0 } : {}),
      },
      WALK_LEG_ROCKER * amount,
      undefined,
      {},
      drop,
      pitches,
    );
  };
}
