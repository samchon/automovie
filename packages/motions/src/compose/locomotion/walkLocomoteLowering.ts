import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanWalkFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanArmTrajectory } from "../internal/AutoMovieMotionHumanArmTrajectory";
import { HumanArmTrajectoryTerms } from "../../posture/internal/HumanArmTrajectoryTerms";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { prepareHumanSampledTrajectory } from "../../posture/internal/prepareHumanSampledTrajectory";
import { walkDescent } from "./walkDescent";
import { walkLeg } from "./walkLeg";
import type { walkLocomoteGround } from "./walkLocomoteGround";
import type { walkLocomoteSwings } from "./walkLocomoteSwings";
import { walkReach } from "./walkReach";
import { walkReachGround } from "./walkReachGround";

/*
 * A stepping gait's root lowering solved in preparation: the lowering that asks
 * for itself (`walkReachGround`) is the one quantity a read would search for,
 * so it is solved exactly at knots AutoKnots places (Vitenti et al. 2024,
 * arXiv:2412.13423; `prepareHumanSampledTrajectory`) with every swing's toe-off and
 * heel strike, where the stances it stands on change, a knot, and read between
 * those knots from a knot trajectory (`prepareHumanKnotTrajectory`, a minimum-jerk path
 * after Flash and Hogan 1985, J. Neurosci. 5(7):1688), no stretch knotted finer
 * than the display's frame grid (`AutoMovieMotionHumanArmTrajectory.STEP`). A read
 * then places the stances under the lowered hips with no root search.
 */
export namespace walkLocomoteLowering {
  /*
   * The lowering's tolerance, metres: the limb solver's place tolerance
   * (`HumanArmTrajectoryTerms.TOLERANCE`, a millimetre) the legs reach their
   * plants to.
   */
  export const TOLERANCE: number = HumanArmTrajectoryTerms.TOLERANCE / 1000;

  /*
   * The stance pitch's tolerance on a foot of a length, degrees: the turn that
   * moves the foot's far end by the lowering's millimetre (`TOLERANCE`), the
   * resolution the contact verdicts read.
   * Parameter foot: The foot's length, metres.
   * Returns: The tolerance, degrees.
   */
  export function pitchTolerance(foot: number): number {
    return (TOLERANCE / foot) * (180 / Math.PI);
  }

  /*
   * The contact events of a walk's swings: every toe-off and heel strike.
   * Parameter swings: The swings.
   * Returns: Their toe-offs and heel strikes.
   */
  export function marks(
    swings: readonly walkLocomoteSwings.ISwing[],
  ): number[] {
    return swings.flatMap((s: walkLocomoteSwings.ISwing): number[] => [
      s.off,
      s.on,
    ]);
  }

  /*
   * Prepare a lowering's knot trajectory, every toe-off, heel strike and stance
   * rocker's hand-over a knot it passes: the stances' pitches turn fastest
   * between those hand-overs, and the lowering the legs ask follows them.
   * Parameter duration: The take's duration, seconds.
   * Parameter swings: Every swing of the plan.
   * Parameter rockers: Each foot's rocker hand-overs, seconds
   * (`walkStepFoot.rockers`); none when absent.
   * Parameter exact: The exact lowering at a second, metres.
   * Returns: The lowering's trajectory.
   */
  export function prepare(
    duration: number,
    swings: readonly walkLocomoteSwings.ISwing[],
    rockers: IRockers | undefined,
    exact: (t: number) => number,
  ): (seconds: number) => number[] {
    return prepareHumanSampledTrajectory({
      from: 0,
      to: duration,
      marks: [
        ...marks(swings),
        ...(rockers?.left ?? []),
        ...(rockers?.right ?? []),
      ],
      sample: (t: number): number[] => [exact(t)],
      tolerance: { kind: "absolute", absolute: TOLERANCE },
      step: AutoMovieMotionHumanArmTrajectory.STEP,
    });
  }

  /*
   * Prepare each foot's stance pitch as trajectories: the pitch its stance rule
   * reaches (`walkReachStance`, a heel-rise search under the settled hip) is
   * solved exactly at knots AutoKnots places, every contact event a knot, each
   * foot's trajectory split at its own toe-offs, heel strikes and rocker
   * hand-overs (`walkStepFoot.rockers`), so a stance's trajectory never reaches
   * across the swing or the hand-over where its pivot changes: a pitch carried
   * past the heel rocker's end would turn the foot about its ball by a heel
   * strike's toes-up pitch and sink its heel. A read then places each foot at
   * its trajectory's pitch with no search.
   * Parameter duration: The take's duration, seconds.
   * Parameter swings: Every swing of the plan.
   * Parameter rockers: Each foot's rocker hand-overs, seconds; none when absent.
   * Parameter foot: The foot's length, metres (`pitchTolerance`).
   * Parameter exact: Each foot's exact pitch at a second, degrees.
   * Returns: Each foot's pitch at a second, degrees.
   */
  export function prepareStances(
    duration: number,
    swings: readonly walkLocomoteSwings.ISwing[],
    rockers: IRockers | undefined,
    foot: number,
    exact: (t: number) => Readonly<Record<AutoMovieHumanSide, number>>,
  ): (seconds: number) => Record<AutoMovieHumanSide, number> {
    function trajectory(side: AutoMovieHumanSide): (seconds: number) => number[] {
      return prepareHumanSampledTrajectory({
        from: 0,
        to: duration,
        marks: marks(swings),
        breaks: [
          ...marks(
            swings.filter(
              (s: walkLocomoteSwings.ISwing): boolean => s.side === side,
            ),
          ),
          ...(rockers?.[side] ?? []),
        ],
        sample: (t: number): number[] => [exact(t)[side]],
        tolerance: { kind: "absolute", absolute: pitchTolerance(foot) },
        step: AutoMovieMotionHumanArmTrajectory.STEP,
      });
    }
    const left: (seconds: number) => number[] = trajectory("left");
    const right: (seconds: number) => number[] = trajectory("right");
    return (seconds: number): Record<AutoMovieHumanSide, number> => ({
      left: left(seconds)[0]!,
      right: right(seconds)[0]!,
    });
  }
  /*
   * A walk's pelvis at a second under its prepared lowering: the stances placed
   * under the lowered hips, a swinging foot's claim kept only as the mark that
   * it bears no stance.
   * Parameter context: What the settling reads of the walk's plan.
   * Parameter t: Action seconds.
   * Parameter feet: The scheduled feet there.
   * Parameter amount: How much the body is walking there.
   * Parameter hips: The pelvis's joint angles there.
   * Parameter resolution: The read's optional FK source.
   * Parameter drop: The prepared lowering, metres.
   * Parameter pitches: Each foot's prepared stance pitch, degrees.
   * Returns: The settled pelvis and feet.
   */
  export function placed(
    context: walkLocomoteGround.IContext,
    t: number,
    feet: Feet,
    amount: number,
    hips: Hips,
    resolution: Resolution,
    drop: number,
    pitches: Readonly<Record<AutoMovieHumanSide, number>>,
  ): walkReach.IGround {
    const read:
      | ReturnType<typeof AutoMovieEngineKinematics.preparePoseResolution>
      | undefined =
      resolution === undefined
        ? undefined
        : prepareHumanPoseResolution.read(resolution);
    const root: IAutoMovieVector3 = context.root(t);
    const frame: walkReach.IPelvis = walkReach.pelvis(
      context.body,
      root,
      context.steps.yaw(t),
      hips,
      feet,
      read,
    );

    // A swinging foot bears no stance; its claim's value is not read under a
    // prepared lowering.
    const claims: Partial<Record<AutoMovieHumanSide, number>> = {};
    for (const side of walkReach.SIDES) {
      const swing: IAutoMovieMotionHumanWalkFoot.IScheduled["swing"] =
        feet[side].swing;
      if (swing === undefined) continue;
      if (context.gait.swing > 1 || swing.u >= walkDescent.START)
        claims[side] = 0;
    }
    return walkReachGround(
      context.body,
      root,
      frame,
      feet,
      claims,
      walkLeg.ROCKER * amount,
      undefined,
      {},
      undefined,
      drop,
      pitches,
    );
  }
}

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
 * A posture read's optional FK source.
 */
type Resolution = Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[2];
