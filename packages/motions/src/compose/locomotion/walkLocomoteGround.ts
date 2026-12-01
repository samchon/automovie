import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieEntry,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanWalkFoot,
  IAutoMovieMotionHumanWalkGait,
  IAutoMovieMotionHumanWalkSteps,
  IAutoMoviePoseResolution,
  IAutoMovieVector3,
} from "@automovie/interface";

import { WALK_TICK } from "./WALK_TICK";
import { walkReachGround } from "./walkReachGround";
import { walkSupportHeight } from "./walkSupportHeight";
import { walkSwing } from "./walkSwing";
import { readHumanPoseResolution } from "../../posture/internal/readHumanPoseResolution";
import { planWalkDescent } from "./walkDescent";
import { prepareWalkLocomoteLowering } from "./walkLocomoteLowering";
import { prepareWalkLocomoteLoweringStances } from "./walkLocomoteLowering";
import { walkLocomoteLoweringPlaced } from "./walkLocomoteLowering";
import { walkReachPelvis } from "./walkReach";
import { runStanceAirborne } from "./runStance";
import { walkReachWeight } from "./walkReach";
import { walkDescentClaim } from "./walkDescent";
import type { IWalkReachGround } from "./walkReach";
import type { IWalkFootEnd } from "./walkFoot";
import type { IWalkReachPelvis } from "./walkReach";
import type { IWalkDescentPlan } from "./walkDescent";
import { WALK_DESCENT_START } from "./walkDescent";
import { WALK_REACH_CLAIM } from "./walkReach";
import { WALK_LEG_ROCKER } from "./walkLeg";
import type { IWalkLocomoteSwingsSwing } from "./walkLocomoteSwings";

/*
 * A stepping gait's pelvis settled against its stances: every swing's flight
 * claim, scheduled descent and stance ends are constants of the step, settled
 * once in toe-off order as the walk is planned, so a read settles only its own
 * second.
 */

/*
 * What the settling reads of the walk's plan.
 */
export interface IWalkLocomoteGroundContext {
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
   * The pelvis path, at its support height when a walk bounds it.
   */
  root: IAutoMovieMotionHumanWalkSteps.IPlan["root"];

  /*
   * The pelvis's joint angles at a second, its stride phase and amount.
   */
  pelvis: (t: number, phase?: number, amount?: number) => Hips;

  /*
   * The body's two-link knee-floor bound.
   */
  claim: (hip: IAutoMovieVector3, ankle: IAutoMovieVector3) => number;

  /*
   * A walk's bounded support height and landing claims; none otherwise.
   */
  support: ReturnType<typeof walkSupportHeight> | undefined;

  /*
   * The swings as the schedule alone has them.
   */
  scheduled: ReturnType<typeof walkSwing>;

  /*
   * Each foot's rocker hand-overs inside its stances, seconds
   * (`walkStepFoot.rockers`); none when absent.
   */
  rockers?: Readonly<Record<AutoMovieHumanSide, readonly number[]>>;
}

/*
 * The settled pelvis of a walk.
 */
export interface IWalkLocomoteGroundGround {
  /*
   * Settle the pelvis at a second.
   * Parameter t: Action seconds.
   * Parameter feet: The scheduled feet there.
   * Parameter amount: How much the body is walking there.
   * Parameter hips: The pelvis's joint angles there.
   * Parameter resolution: The read's optional FK source.
   * Returns: The settled pelvis and feet.
   */
  settle(
    t: number,
    feet: Feet,
    amount?: number,
    hips?: Hips,
    resolution?: Resolution,
  ): IWalkReachGround;

  /*
   * A foot's settled stance at one of the swings' prepared ends.
   * Parameter side: The foot.
   * Parameter t: The end's action second.
   * Returns: The settled foot there.
   */
  end(side: AutoMovieHumanSide, t: number): IWalkFootEnd;
}

/*
 * The already evaluated pelvis at the current action second.
 */
interface IReachAt {
  /*
   * The action second it was evaluated at.
   */
  seconds: number;

  /*
   * The pelvis there.
   */
  pelvis: IWalkReachPelvis;
}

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

/*
 * Settle the pelvis at a second from the prepared swing claims.
 * Parameter context: What the settling reads of the walk's plan.
 * Parameter flights: Each running swing's claims at its two ends.
 * Parameter descents: Each swing's scheduled descent.
 * Parameter t: Action seconds.
 * Parameter feet: The scheduled feet there.
 * Parameter amount: How much the body is walking there.
 * Parameter hips: The pelvis's joint angles there.
 * Parameter resolution: The read's optional FK source.
 * Returns: The settled pelvis and feet.
 */
function ground(
  context: IWalkLocomoteGroundContext,
  flights: ReadonlyMap<string, [number, number]>,
  descents: ReadonlyMap<string, IWalkDescentPlan>,
  t: number,
  feet: Feet,
  amount: number,
  hips: Hips,
  resolution: Resolution,
): IWalkReachGround {
  const read:
    | IAutoMoviePoseResolution
    | undefined =
    resolution === undefined
      ? undefined
      : readHumanPoseResolution(resolution);
  const root: IAutoMovieVector3 = context.root(t);
  const frame: IWalkReachPelvis = walkReachPelvis(
    context.body,
    root,
    context.steps.yaw(t),
    hips,
    feet,
    read,
  );
  const current: IReachAt = { seconds: t, pelvis: frame };
  const claims: Partial<Record<AutoMovieHumanSide, number>> = {};
  for (const side of ["left", "right"] as const) {
    const swing: IAutoMovieMotionHumanWalkFoot.IScheduled["swing"] =
      feet[side].swing;
    if (swing === undefined) continue;
    if (context.gait.swing > 1) {
      claims[side] = runStanceAirborne(
        prepared(flights, side, swing),
        swing.u,
      );
      continue;
    }
    if (swing.u < WALK_DESCENT_START) continue;
    // The airborne ankle does not lower its support. Transfer only the
    // lowering the landing foot actually needs at the instant of strike.
    if (context.support !== undefined) {
      const weight: number = walkReachWeight(feet[side]);
      const landing: number =
        weight === 0 ? 0 : context.support.landing(side, swing.on);
      claims[side] = -WALK_REACH_CLAIM + weight * (landing + WALK_REACH_CLAIM);
      continue;
    }
    claims[side] = walkDescentClaim(
      prepared(descents, side, swing),
      swing.u,
      reaching(context, side, swing, swing.u, read, current),
      -WALK_REACH_CLAIM,
    );
  }
  return walkReachGround(
    context.body,
    root,
    frame,
    feet,
    claims,
    // The forefoot rocker is a stepping foot's: it comes in with the gait and goes with it, so a walk stands flat where it starts and stops.
    WALK_LEG_ROCKER * amount,
    undefined,
    {},
    undefined,
    undefined,
    {},
    // The claims' rounding comes in with the gait too, so a walk opens on
    // the root of the stance it starts in.
    amount,
  );
}

/*
 * A swing's prepared constant, kept by its foot and toe-off.
 * Parameter table: The prepared constants.
 * Parameter side: The swinging foot.
 * Parameter swing: The swing.
 * Returns: Its constant.
 */
function prepared<T>(
  table: ReadonlyMap<string, T>,
  side: AutoMovieHumanSide,
  swing: Pick<IWalkLocomoteSwingsSwing, "off">,
): T {
  const value: T | undefined = table.get(`${side}:${swing.off}`);
  if (value === undefined)
    throw new Error(
      `walkLocomoteGround: the ${side} swing from ${swing.off} s is not prepared.`,
    );
  return value;
}

/*
 * The lowering a swinging leg asks of the pelvis at a share of its swing for
 * the ankle the schedule swings there, read from the schedule alone so that it
 * needs no settled pelvis and every instant settles the same.
 * Parameter context: What the settling reads of the walk's plan.
 * Parameter side: The swinging foot.
 * Parameter swing: The swing's toe-off and heel strike.
 * Parameter u: The share of the swing.
 * Parameter resolution: The FK reader.
 * Parameter current: The pelvis already evaluated at the read's second.
 * Parameter ankle: The ankle the claim is read for; the scheduled swing's when
 * absent.
 * Returns: The lowering, metres.
 */
function reaching(
  context: IWalkLocomoteGroundContext,
  side: AutoMovieHumanSide,
  swing: Pick<IWalkLocomoteSwingsSwing, "off" | "on">,
  u: number,
  resolution?: IAutoMoviePoseResolution,
  current?: IReachAt,
  ankle?: IAutoMovieVector3,
): number {
  const t: number = swing.off + u * (swing.on - swing.off);
  const frame: IWalkReachPelvis =
    current?.seconds === t
      ? current.pelvis
      : walkReachPelvis(
          context.body,
          context.root(t),
          context.steps.yaw(t),
          context.pelvis(t),
          {
            left: context.steps.foot("left", t),
            right: context.steps.foot("right", t),
          },
          resolution,
        );
  return context.claim(
    frame.hips[side],
    ankle ?? context.scheduled(side, swing)(u).placement.ankle,
  );
}

/*
 * A foot as its schedule alone has it, before any pelvis is settled.
 * Parameter foot: The scheduled foot.
 * Returns: Its ankle, rotation and toes.
 */
export function walkLocomoteGroundScheduled(
  foot: IAutoMovieMotionHumanWalkFoot.IScheduled,
): IWalkFootEnd {
  return {
    ankle: foot.placement.ankle,
    rotation: foot.placement.rotation,
    toes: foot.toes,
  };
}

/*
 * Prepare the settling of a walk's pelvis. In toe-off order each swing's
 * stance ends a tick and two ticks before it leaves are settled, then its
 * flight claim (a run's) or its scheduled descent (a gait whose support
 * height is not bounded); every swing's landing and the other foot's stance
 * at its mid-swing are settled after. A stance is settled at an earlier
 * second than the swing it departs into, so each settle reads only swings
 * already prepared.
 * Parameter context: What the settling reads of the walk's plan.
 * Parameter swings: Every swing of the plan in toe-off order.
 * Returns: The settled pelvis at any second and the swings' settled ends.
 */
export function prepareWalkLocomoteGround(
  context: IWalkLocomoteGroundContext,
  swings: readonly IWalkLocomoteSwingsSwing[],
): IWalkLocomoteGroundGround {
  const flights: Map<string, [number, number]> = new Map();
  const descents: Map<string, IWalkDescentPlan> = new Map();
  const ends: IAutoMovieEntry<string, IWalkFootEnd>[] = [];
  const settle: IWalkLocomoteGroundGround["settle"] = (
    t: number,
    feet: Feet,
    amount: number = context.steps.amount(t),
    hips: Hips = context.pelvis(t, context.steps.phase(t), amount),
    resolution?: Resolution,
  ): IWalkReachGround =>
    ground(context, flights, descents, t, feet, amount, hips, resolution);
  function settleEnd(side: AutoMovieHumanSide, t: number): void {
    {
const next: IAutoMovieEntry<string, IWalkFootEnd> = { key: `${side}:${t}`, value: settle(t, {
        left: context.steps.foot("left", t),
        right: context.steps.foot("right", t),
      }).feet[side] };
const at: number = ends.findIndex((entry: IAutoMovieEntry<string, IWalkFootEnd>): boolean => entry.key === next.key);
if (at < 0) ends.push(next);
else ends[at] = next;
}
  }
  const end: IWalkLocomoteGroundGround["end"] = (
    side: AutoMovieHumanSide,
    t: number,
  ): IWalkFootEnd => {
    const settled: IWalkFootEnd | undefined = ends.find((entry: IAutoMovieEntry<string, IWalkFootEnd>): boolean => entry.key === `${side}:${t}`)?.value;
    if (settled === undefined)
      throw new Error(
        `walkLocomoteGround: no ${side} stance end is prepared at ${t} s.`,
      );
    return settled;
  };
  for (const swing of swings) {
    settleEnd(swing.side, swing.off - WALK_TICK);
    settleEnd(swing.side, swing.off - 2 * WALK_TICK);
    // A foot in flight bears nothing: it claims what its stance claimed
    // when it left and what the next claims when it lands, blended. What
    // its stance claimed is its settled stance's, a tick before the
    // toe-off as the swing departs from it (`walkSwing`): the schedule's
    // toe-off ankle stands below the heel the stance's rule raises, and
    // claimed from it the pelvis dropped at every toe-off.
    if (context.gait.swing > 1) {
      const sampled: IAutoMoviePoseResolution = AutoMovieEngineKinematics.preparePoseResolution();
      flights.set(`${swing.side}:${swing.off}`, [
        reaching(
          context,
          swing.side,
          swing,
          0,
          sampled,
          undefined,
          end(swing.side, swing.off - WALK_TICK).ankle,
        ),
        reaching(context, swing.side, swing, 1, sampled),
      ]);
    } else if (context.support === undefined) {
      const sampled: IAutoMoviePoseResolution = AutoMovieEngineKinematics.preparePoseResolution();
      descents.set(
        `${swing.side}:${swing.off}`,
        planWalkDescent((u: number): number =>
          reaching(context, swing.side, swing, u, sampled),
        ),
      );
    }
  }
  for (const swing of swings) {
    settleEnd(swing.side, swing.on);
    settleEnd(
      swing.side === "left" ? "right" : "left",
      (swing.off + swing.on) / 2,
    );
  }

  // The root's lowering, the one quantity a read would search for, solved
  // here at knots AutoKnots places between the toe-offs and heel strikes
  // (`walkLocomoteLowering.prepare`) and read between them from their
  // trajectory, so a read places the stances under it with no root search.
  // Each knot's exact settling, read by both trajectories: kept for this
  // preparation alone.
  const solved: Map<number, IWalkReachGround> = new Map();
  function exact(t: number): IWalkReachGround {
    const known: IWalkReachGround | undefined = solved.get(t);
    if (known !== undefined) return known;
    const amount: number = context.steps.amount(t);
    const out: IWalkReachGround = ground(
      context,
      flights,
      descents,
      t,
      {
        left: context.steps.foot("left", t),
        right: context.steps.foot("right", t),
      },
      amount,
      context.pelvis(t, context.steps.phase(t), amount),
      undefined,
    );
    solved.set(t, out);
    return out;
  }
  const lowering: (seconds: number) => number[] =
    prepareWalkLocomoteLowering(
      context.steps.duration,
      swings,
      context.rockers,
      (t: number): number => context.root(t).y - exact(t).root.y,
    );
  // Each foot's stance pitch, the heel-rise search a read would make,
  // solved the same way between that foot's own contact events.
  const pitches: (seconds: number) => Record<AutoMovieHumanSide, number> =
    prepareWalkLocomoteLoweringStances(
      context.steps.duration,
      swings,
      context.rockers,
      context.body.measure.footLength,
      (t: number): Record<AutoMovieHumanSide, number> => exact(t).pitches,
    );
  return {
    settle: (
      t: number,
      feet: Feet,
      amount: number = context.steps.amount(t),
      hips: Hips = context.pelvis(t, context.steps.phase(t), amount),
      resolution?: Resolution,
    ): IWalkReachGround =>
      walkLocomoteLoweringPlaced(
        context,
        t,
        feet,
        amount,
        hips,
        resolution,
        lowering(t)[0]!,
        pitches(t),
      ),
    end,
  };
}
