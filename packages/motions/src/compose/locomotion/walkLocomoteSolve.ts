import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieEntry,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanWalkFoot,
  IAutoMovieMotionHumanWalkGait,
  IAutoMovieMotionHumanWalkSteps,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanSampledTrajectory } from "../../posture/internal/prepareHumanSampledTrajectory";
import { HUMAN_ARM_TRAJECTORY_STEP } from "../internal/HUMAN_ARM_TRAJECTORY_STEP";
import { walkSwing } from "./walkSwing";
import { walkReachPrepareSwing } from "./walkReach";
import { prepareWalkReachSwingPrepareFlexion } from "./prepareWalkReachSwing";
import { walkLocomoteGroundScheduled } from "./walkLocomoteGround";
import type { IWalkLocomoteGroundContext } from "./walkLocomoteGround";
import type { IWalkLocomoteGroundGround } from "./walkLocomoteGround";
import type { IWalkLocomoteSwingsSwing } from "./walkLocomoteSwings";
import { WALK_LOCOMOTE_LOWERING_TOLERANCE } from "./walkLocomoteLowering";
import { WALK_REACH_FADE } from "./walkReach";
import type { IWalkPostureSettled } from "./walkPosture";
import type { IWalkReachGround } from "./walkReach";
import type { IWalkFootEnd } from "./walkFoot";
import type { IPrepareWalkReachSwingReached } from "./prepareWalkReachSwing";

/*
 * A stepping gait's legs at a second: the pelvis settled against the stances
 * and each swinging foot reached inside its leg's ranges under it, the running
 * swings holding the reach of the stance they leave and the backward walking
 * swings their thigh's flexion at toe-off, settled once per swing as the walk
 * is planned.
 */

/*
 * What the legs read of the walk's plan.
 */
export interface IWalkLocomoteSolveContext {
  /*
   * The plan's fixed body.
   */
  body: IAutoMovieMotionHumanBody;

  /*
   * The gait.
   */
  gait: IAutoMovieMotionHumanWalkGait;

  /*
   * The walk's step schedule.
   */
  steps: IAutoMovieMotionHumanWalkSteps.IPlan;

  /*
   * The pelvis's joint angles at a second, its stride phase and amount.
   */
  pelvis: IWalkLocomoteGroundContext["pelvis"];

  /*
   * The pelvis settled against the stances.
   */
  ground: IWalkLocomoteGroundGround;

  /*
   * The swings joining their settled stance ends.
   */
  reached: ReturnType<typeof walkSwing>;
}

/*
 * A leg's swing kept inside its ranges under a settled pelvis.
 */
type Ranged = (
  settled: IWalkReachGround,
  foot: IAutoMovieMotionHumanWalkFoot.IFoot,
  share?: number,
  leaving?: IAutoMovieVector3,
  given?: number,
  flexion?: number,
) => IPrepareWalkReachSwingReached;

/*
 * A running swing's prepared departure excess.
 * Parameter leavings: The excesses by foot and toe-off.
 * Parameter side: The swinging foot.
 * Parameter off: Its toe-off, action seconds.
 * Returns: The excess, world metres.
 */
function leaving(
  leavings: ReadonlyMap<string, IAutoMovieVector3>,
  side: AutoMovieHumanSide,
  off: number,
): IAutoMovieVector3 {
  const excess: IAutoMovieVector3 | undefined = leavings.get(`${side}:${off}`);
  if (excess === undefined)
    throw new Error(
      `walkLocomoteSolve: the ${side} swing from ${off} s is not prepared.`,
    );
  return excess;
}

/*
 * Prepare the legs' solve: both legs' range readers, the footfalls taken in
 * place at the arrival, and each running swing's departure excess, how far
 * its leg's reach moves the stance it leaves, settled at its toe-off.
 * Parameter context: What the legs read of the walk's plan.
 * Parameter swings: Every swing of the plan.
 * Returns: The solve of the legs at a second.
 */
export function prepareWalkLocomoteSolve(
  context: IWalkLocomoteSolveContext,
  swings: readonly IWalkLocomoteSwingsSwing[],
): (
  seconds: number,
  legs: readonly AutoMovieHumanSide[],
  phase: number,
  amount: number,
  resolution?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[2],
) => IWalkPostureSettled {
  const { body, gait, steps }: IWalkLocomoteSolveContext = context;
  const ranged: Record<AutoMovieHumanSide, Ranged> = {
    left: walkReachPrepareSwing(body, "left"),
    right: walkReachPrepareSwing(body, "right"),
  };
  // The landings of footfalls taken in place at the arrival, by foot and heel strike.
  const turning: readonly string[] = Array.from(steps.stances
      .filter(
        (s: IAutoMovieMotionHumanWalkSteps.IStance): boolean =>
          s.inPlace === true,
      )
      .map(
        (s: IAutoMovieMotionHumanWalkSteps.IStance): string =>
          `${s.side}:${s.from}`,
      )).filter(
(item: string, index: number, list: readonly string[]): boolean => list.indexOf(item) === index,
);
  // A running swing holds its reach from the stance it leaves: a constant
  // of the step, kept by its foot and toe-off.
  const leavings: Map<string, IAutoMovieVector3> = new Map();
  if (gait.swing > 1)
    for (const swing of swings) {
      const departure: IAutoMovieMotionHumanWalkFoot.IFoot = context.reached(
        swing.side,
        swing,
      )(0);
      leavings.set(
        `${swing.side}:${swing.off}`,
        AutoMovieEngineVector3.subtract(
          ranged[swing.side](
            context.ground.settle(swing.off, {
              left: steps.foot("left", swing.off),
              right: steps.foot("right", swing.off),
            }),
            departure,
          ).ankle,
          departure.placement.ankle,
        ),
      );
    }
  // A backward walking swing's thigh flexes no further than at its toe-off
  // (`prepareWalkReachSwing`): a swing whose travel turns more than 120
  // degrees from the pelvis's facing steps backward, the footprints' own
  // rule (`walkStepsFootprints`), and its bound is its thigh's flexion over
  // the foot it leaves, settled at the toe-off; a foot that stays within the
  // limb solver's place tolerance steps in place.
  const flexions: IAutoMovieEntry<string, number>[] = [];
  if (gait.swing <= 1) {
    const flexed: Record<
      AutoMovieHumanSide,
      (settled: IWalkReachGround, ankle: IAutoMovieVector3) => number
    > = {
      left: prepareWalkReachSwingPrepareFlexion(body, "left"),
      right: prepareWalkReachSwingPrepareFlexion(body, "right"),
    };
    for (const swing of swings) {
      const read: (share: number) => IAutoMovieMotionHumanWalkFoot.IFoot =
        context.reached(swing.side, swing);
      const from: IAutoMovieVector3 = read(0).placement.ankle;
      const to: IAutoMovieVector3 = read(1).placement.ankle;
      const travel: number = Math.hypot(to.x - from.x, to.z - from.z);
      if (travel <= WALK_LOCOMOTE_LOWERING_TOLERANCE) continue;
      const middle: number = (swing.off + swing.on) / 2;
      const yaw: number =
        (context.ground.settle(middle, {
          left: steps.foot("left", middle),
          right: steps.foot("right", middle),
        }).yaw *
          Math.PI) /
        180;
      if (
        (to.x - from.x) * Math.sin(yaw) + (to.z - from.z) * Math.cos(yaw) >=
        -0.5 * travel
      )
        continue;
      // The pelvis at the toe-off as every second's solve settles it.
      const amount: number = steps.amount(swing.off);
      {
const next: IAutoMovieEntry<string, number> = { key: `${swing.side}:${swing.off}`, value: flexed[swing.side](
          context.ground.settle(
            swing.off,
            {
              left: steps.foot("left", swing.off),
              right: steps.foot("right", swing.off),
            },
            amount,
            context.pelvis(swing.off, steps.phase(swing.off), amount),
          ),
          from,
        ) };
const at: number = flexions.findIndex((entry: IAutoMovieEntry<string, number>): boolean => entry.key === next.key);
if (at < 0) flexions.push(next);
else flexions[at] = next;
}
    }
  }
  // Each swing's floor-clearing lift, the one search of a swing's read,
  // solved at knots AutoKnots places over the swing's share (Vitenti et
  // al. 2024, arXiv:2412.13423) to the lowering's millimetre
  // (`walkLocomoteLowering.TOLERANCE`), knots forced at the edges of the reach
  // ranges' fades (`walkReach.FADE`), where the ranges' rule changes, and
  // read between them from a knot trajectory (`prepareHumanSampledTrajectory`); a
  // read then raises the foot only by what still sinks (closed form).
  const lifts: IAutoMovieEntry<string, (u: number) => number[]>[] = [];
  for (const swing of swings)
    {
const next: IAutoMovieEntry<string, (u: number) => number[]> = { key: `${swing.side}:${swing.off}`, value: prepareHumanSampledTrajectory({
        from: 0,
        to: 1,
        marks: [WALK_REACH_FADE, 1 - WALK_REACH_FADE],
        sample: (u: number): number[] => {
          const t: number = swing.off + u * (swing.on - swing.off);
          return [
            ranged[swing.side](
              context.ground.settle(t, {
                left: steps.foot("left", t),
                right: steps.foot("right", t),
              }),
              context.reached(swing.side, swing)(u),
              undefined,
              undefined,
              undefined,
              flexions.find((entry: IAutoMovieEntry<string, number>): boolean => entry.key === `${swing.side}:${swing.off}`)?.value,
            ).lift,
          ];
        },
        tolerance: {
          kind: "absolute",
          absolute: WALK_LOCOMOTE_LOWERING_TOLERANCE,
        },
        step: HUMAN_ARM_TRAJECTORY_STEP / (swing.on - swing.off),
      }) };
const at: number = lifts.findIndex((item: IAutoMovieEntry<string, (u: number) => number[]>): boolean => item.key === next.key);
if (at < 0) lifts.push(next);
else lifts[at] = next;
}
  return (
    t: number,
    legs: readonly AutoMovieHumanSide[],
    phase: number,
    amount: number,
    resolution?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[2],
  ): IWalkPostureSettled => {
    const feet: Record<
      AutoMovieHumanSide,
      IAutoMovieMotionHumanWalkFoot.IScheduled
    > = {
      left: steps.foot("left", t),
      right: steps.foot("right", t),
    };
    const hips: readonly [number, number, number] = context.pelvis(
      t,
      phase,
      amount,
    );
    const settled: IWalkReachGround = context.ground.settle(
      t,
      feet,
      amount,
      hips,
      resolution,
    );
    function reach(side: AutoMovieHumanSide): IWalkFootEnd {
      const swing: IAutoMovieMotionHumanWalkFoot.IScheduled["swing"] =
        feet[side].swing;
      if (!legs.includes(side))
        return walkLocomoteGroundScheduled(feet[side]);
      if (swing === undefined) return settled.feet[side];
      return ranged[side](
        settled,
        context.reached(side, swing)(swing.u),
        // The bounds fade in from the stance left, which a turning pelvis can
        // leave outside them; the stance reached is settled inside them, so a
        // walk's swing keeps them to its landing. A turn in place, or a
        // footfall taken in place at the arrival, lands with the leg folded
        // under the turning body, where those ranges and the stance's rockers
        // disagree: it fades both, so it lands on the stance it reaches.
        steps.inPlace === true || turning.includes(`${side}:${swing.on}`)
          ? swing.u
          : Math.min(swing.u, 0.5),
        gait.swing > 1 ? leaving(leavings, side, swing.off) : undefined,
        Math.max(0, lifts.find((entry: IAutoMovieEntry<string, (u: number) => number[]>): boolean => entry.key === `${side}:${swing.off}`)?.value?.(swing.u)[0] ?? 0),
        flexions.find((entry: IAutoMovieEntry<string, number>): boolean => entry.key === `${side}:${swing.off}`)?.value,
      );
    }
    return {
      feet,
      hips,
      settled,
      reached: { left: reach("left"), right: reach("right") },
    };
  };
}
