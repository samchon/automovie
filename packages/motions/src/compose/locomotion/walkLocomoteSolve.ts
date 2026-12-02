import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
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
import type {
  IWalkLocomoteSwingPlaces,
  IWalkLocomoteSwingsSwing,
} from "./walkLocomoteSwings";
import type { IWalkStepFootFlight, IWalkStepFootScheduled } from "./walkStepFoot";
import type { IWalkStepsPlanResult } from "./walkSteps";
import { WALK_LOCOMOTE_LOWERING_TOLERANCE } from "./walkLocomoteLowering";
import { WALK_REACH_FADE } from "./walkReach";
import type { IWalkPostureSettled } from "./walkPosture";
import type { IWalkReachGround } from "./walkReach";
import type { IWalkPostureReached } from "./walkPosture";
import type { IWalkReachStance } from "./walkReachStance";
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
  steps: IWalkStepsPlanResult;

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
  ratio?: number,
  leaving?: IAutoMovieVector3,
  given?: number,
  flexion?: number,
) => IPrepareWalkReachSwingReached;

/*
 * A swing as the solve reads it.
 */
interface ISwing {
  /*
   * The swing joining its settled stance ends, at a ratio of it.
   */
  read: (u: number) => IAutoMovieMotionHumanWalkFoot.IFoot;

  /*
   * A running swing's departure excess: how far its leg's reach moves the stance
   * it leaves, world metres; none for a walk's.
   */
  excess: IAutoMovieVector3 | undefined;

  /*
   * A backward walking swing's thigh flexion bound, radians; none otherwise.
   */
  flexion: number | undefined;

  /*
   * Its floor-clearing lift at a ratio of it, metres.
   */
  lift: (u: number) => number[];

  /*
   * Whether its ranges fade to its landing.
   */
  fades: boolean;
}

/*
 * Prepare the legs' solve: both legs' range readers, the footfalls taken in
 * place at the arrival, and each running swing's departure excess, how far
 * its leg's reach moves the stance it leaves, settled at its toe-off.
 * Parameter context: What the legs read of the walk's plan.
 * Parameter swings: Every swing of the plan.
 * Parameter places: Each footfall's position among the ordered swings.
 * Returns: The solve of the legs at a second.
 */
export function prepareWalkLocomoteSolve(
  context: IWalkLocomoteSolveContext,
  swings: readonly IWalkLocomoteSwingsSwing[],
  places: IWalkLocomoteSwingPlaces,
): PrepareWalkSolve {
  const { body, gait, steps }: IWalkLocomoteSolveContext = context;
  const leftRanged: Ranged = walkReachPrepareSwing(body, "left");
  const rightRanged: Ranged = walkReachPrepareSwing(body, "right");
  function settle(t: number): IWalkReachGround {
    return context.ground.settle(t, {
      left: steps.foot("left", t),
      right: steps.foot("right", t),
    });
  }
  const flexion: (
    swing: IWalkLocomoteSwingsSwing,
    read: ISwing["read"],
  ) => number | undefined = prepareFlexion(context);
  const prepared: readonly ISwing[] = swings
    .map(
      (
        swing: IWalkLocomoteSwingsSwing,
      ): Pick<ISwing, "read" | "excess"> &
        Pick<IPlanned, "swing" | "ranged"> => {
        const ranged: Ranged =
          swing.side === "left" ? leftRanged : rightRanged;
        const read: ISwing["read"] = context.reached(swing.side, swing);
        // A running swing holds its reach from the stance it leaves: a constant
        // of the step.
        return {
          swing,
          ranged,
          read,
          excess:
            gait.swing > 1
              ? leaving(ranged, settle(swing.off), read(0))
              : undefined,
        };
      },
    )
    .map(
      (each): IPlanned => ({
        ...each,
        flexion: flexion(each.swing, each.read),
      }),
    )
    .map(
      ({ swing, ranged, ...own }: IPlanned): ISwing => ({
        ...own,
        // Each swing's floor-clearing lift, the one search of a swing's read,
        // solved at knots AutoKnots places over the swing's ratio (Vitenti et
        // al. 2024, arXiv:2412.13423) to the lowering's millimetre
        // (`walkLocomoteLowering.TOLERANCE`), knots forced at the edges of the reach
        // ranges' fades (`walkReach.FADE`), where the ranges' rule changes, and
        // read between them from a knot trajectory (`prepareHumanSampledTrajectory`); a
        // read then raises the foot only by what still sinks (closed form).
        lift: prepareHumanSampledTrajectory({
          start: 0,
          end: 1,
          marks: [WALK_REACH_FADE, 1 - WALK_REACH_FADE],
          sample: (ratio: number): number[] => [
            ranged(
              settle(swing.off + ratio * (swing.on - swing.off)),
              own.read(ratio),
              undefined,
              undefined,
              undefined,
              own.flexion,
            ).lift,
          ],
          tolerance: {
            kind: "absolute",
            absolute: WALK_LOCOMOTE_LOWERING_TOLERANCE,
          },
          step: HUMAN_ARM_TRAJECTORY_STEP / (swing.on - swing.off),
        }),
        // The bounds fade in from the stance left, which a turning pelvis can
        // leave outside them; the stance reached is settled inside them, so a
        // walk's swing keeps them to its landing. A turn in place, or a
        // footfall taken in place at the arrival, lands with the leg folded
        // under the turning body, where those ranges and the stance's rockers
        // disagree: it fades both, so it lands on the stance it reaches.
        fades:
          steps.inPlace === true ||
          steps.stances.some(
            (stance: IAutoMovieMotionHumanWalkSteps.IStance): boolean =>
              stance.inPlace === true &&
              stance.side === swing.side &&
              stance.start === swing.on,
          ),
      }),
    );
  const reachedLeft: IReach = prepareReach(
    "left", leftRanged, places.left, prepared,
  );
  const reachedRight: IReach = prepareReach(
    "right", rightRanged, places.right, prepared,
  );
  const scheduled: IReach = (_settled, foot) => walkLocomoteGroundScheduled(foot);
  return (legs: readonly AutoMovieHumanSide[]): WalkSolve => {
    const left: IReach = legs.includes("left") ? reachedLeft : scheduled;
    const right: IReach = legs.includes("right") ? reachedRight : scheduled;
    return (t, phase, amount, film): IWalkPostureSettled => {
      const feet: Record<AutoMovieHumanSide, IWalkStepFootScheduled> = {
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
        film,
      );
      return {
        feet,
        hips,
        settled,
        reached: {
          left: left(settled, feet.left),
          right: right(settled, feet.right),
        },
      };
    };
  };
}

type PrepareWalkSolve = (legs: readonly AutoMovieHumanSide[]) => WalkSolve;

type WalkSolve = (
  t: number,
  phase: number,
  amount: number,
  film?: number,
) => IWalkPostureSettled;

/*
 * A swing before its lift is solved.
 */
interface IPlanned extends Omit<ISwing, "lift" | "fades"> {
  /*
   * The swing.
   */
  swing: IWalkLocomoteSwingsSwing;

  /*
   * Its leg's ranges.
   */
  ranged: Ranged;
}

/*
 * A running swing's departure excess: how far its leg's reach moves the stance
 * it leaves, world metres.
 */
function leaving(
  ranged: Ranged,
  settled: IWalkReachGround,
  departure: IAutoMovieMotionHumanWalkFoot.IFoot,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.subtract(
    ranged(settled, departure).ankle,
    departure.placement.ankle,
  );
}

/*
 * A backward walking swing's thigh flexes no further than at its toe-off
 * (`prepareWalkReachSwing`): a swing whose travel turns more than 120
 * degrees from the pelvis's facing steps backward, the footprints' own
 * rule (`walkStepsFootprints`), and its bound is its thigh's flexion over
 * the foot it leaves, settled at the toe-off; a foot that stays within the
 * limb solver's place tolerance steps in place.
 */
function prepareFlexion({
  body,
  gait,
  steps,
  pelvis,
  ground,
}: IWalkLocomoteSolveContext): (
  swing: IWalkLocomoteSwingsSwing,
  read: ISwing["read"],
) => number | undefined {
  if (gait.swing > 1) return (): undefined => undefined;
  const left: ReturnType<typeof prepareWalkReachSwingPrepareFlexion> =
    prepareWalkReachSwingPrepareFlexion(body, "left");
  const right: ReturnType<typeof prepareWalkReachSwingPrepareFlexion> =
    prepareWalkReachSwingPrepareFlexion(body, "right");
  return (
    swing: IWalkLocomoteSwingsSwing,
    read: ISwing["read"],
  ): number | undefined => {
    const from: IAutoMovieVector3 = read(0).placement.ankle;
    const to: IAutoMovieVector3 = read(1).placement.ankle;
    const travel: number = Math.hypot(to.x - from.x, to.z - from.z);
    if (travel <= WALK_LOCOMOTE_LOWERING_TOLERANCE) return undefined;
    const middle: number = (swing.off + swing.on) / 2;
    const yaw: number =
      (ground.settle(middle, {
        left: steps.foot("left", middle),
        right: steps.foot("right", middle),
      }).yaw *
        Math.PI) /
      180;
    if (
      (to.x - from.x) * Math.sin(yaw) + (to.z - from.z) * Math.cos(yaw) >=
      -0.5 * travel
    )
      return undefined;
    // The pelvis at the toe-off as every second's solve settles it.
    const amount: number = steps.amount(swing.off);
    return (swing.side === "left" ? left : right)(
      ground.settle(
        swing.off,
        {
          left: steps.foot("left", swing.off),
          right: steps.foot("right", swing.off),
        },
        amount,
        pelvis(swing.off, steps.phase(swing.off), amount),
      ),
      from,
    );
  };
}

/*
 * A foot as reached under a settled pelvis, where the legs ask it.
 */
type IReach = (
  settled: IWalkReachGround,
  foot: IWalkStepFootScheduled,
) => IWalkPostureReached;

/*
 * One foot as reached.
 */
function prepareReach(
  side: AutoMovieHumanSide,
  ranged: Ranged,
  places: readonly (number | undefined)[],
  prepared: readonly ISwing[],
): IReach {
  return (
    settled: IWalkReachGround,
    foot: IWalkStepFootScheduled,
  ): IWalkPostureReached => {
    const swing: IWalkStepFootFlight | undefined = foot.swing;
    if (swing === undefined) {
      const { end, contact }: IWalkReachStance = settled.stances[side]();
      return { ...end, contact };
    }
    const place: number | undefined = places[swing.place];
    const own: ISwing | undefined =
      place === undefined ? undefined : prepared[place];
    if (own === undefined)
      throw new Error(
        `walkLocomoteSolve: the ${side} swing from ${swing.off} s is not prepared.`,
      );
    return ranged(
      settled,
      own.read(swing.u),
      own.fades ? swing.u : Math.min(swing.u, 0.5),
      own.excess,
      Math.max(0, own.lift(swing.u)[0] ?? 0),
      own.flexion,
    );
  };
}
