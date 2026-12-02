import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanWalkFoot,
  IAutoMovieMotionHumanWalkGait,
  IAutoMovieVector3,
} from "@automovie/interface";

import { WALK_TICK } from "./WALK_TICK";
import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import { prepareWalkReachGround } from "./walkReachGround";
import { prepareWalkSupportHeight } from "./walkSupportHeight";
import { walkSwing } from "./walkSwing";
import { planWalkDescent } from "./walkDescent";
import { prepareWalkLocomoteLowering } from "./walkLocomoteLowering";
import { prepareWalkLocomoteLoweringPlaced } from "./walkLocomoteLowering";
import { prepareWalkReachPelvis } from "./walkReach";
import { prepareRunStanceAirborne } from "./runStance";
import { walkReachWeight } from "./walkReach";
import { prepareWalkDescentClaim } from "./walkDescent";
import type { IWalkReachGround } from "./walkReach";
import type { IWalkReachStance } from "./walkReachStance";
import type { IWalkFootEnd } from "./walkFoot";
import type { IWalkReachPelvis } from "./walkReach";
import { WALK_DESCENT_START } from "./walkDescent";
import { WALK_REACH_CLAIM } from "./walkReach";
import { WALK_LEG_ROCKER } from "./walkLeg";
import type {
  IWalkLocomoteSwingPlaces,
  IWalkLocomoteSwingsSwing,
} from "./walkLocomoteSwings";
import type { IWalkStepFootFlight, IWalkStepFootScheduled } from "./walkStepFoot";
import type { IWalkStepsPlanResult } from "./walkSteps";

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
  steps: IWalkStepsPlanResult;

  /*
   * The pelvis path, at its support height when a walk bounds it.
   */
  root: IWalkStepsPlanResult["root"];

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
  support: ReturnType<typeof prepareWalkSupportHeight> | undefined;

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
   * Returns: The settled pelvis and feet.
   */
  settle(
    t: number,
    feet: Feet,
    amount?: number,
    hips?: Hips,
    film?: number,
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
 * The two scheduled feet at an action second.
 */
type Feet = Record<AutoMovieHumanSide, IWalkStepFootScheduled>;

/*
 * The pelvis's three joint angles at an action second, degrees.
 */
type Hips = readonly [number, number, number];

/*
 * The lowering a swinging leg asks of the pelvis at a ratio of its swing, under
 * the pelvis already evaluated at the read's second where the ratio falls on it,
 * for the scheduled ankle or another.
 */
type IReaching = (
  u: number,
  current?: IReachAt,
  ankle?: IAutoMovieVector3,
) => number;

/*
 * The already evaluated pelvis at the current action second.
 */
interface IReachAt {
  /*
   * The action second it was evaluated at.
   */
  time: number;

  /*
   * The pelvis there.
   */
  pelvis: IWalkReachPelvis;
}

/*
 * A swing as it is prepared: its claim on the pelvis over the swing.
 */
interface IClaim {
  /*
   * A running swing's claim at a ratio of it, metres; none for a walk's.
   */
  flight: ((u: number) => number) | undefined;

  /*
   * A walking swing's scheduled descent at a ratio of it and the lowering its
   * leg asks there, metres; none for a run's, and where the support height is
   * bounded.
   */
  descent: ((u: number, actual: number, from: number) => number) | undefined;

  /*
   * The lowering its leg asks.
   */
  reaching: IReaching;
}

/*
 * The pelvis settled at a second, from the scheduled feet, how much the body is
 * walking there and the pelvis's joint angles there.
 */
type IGround = (
  t: number,
  feet: Feet,
  amount: number,
  hips: Hips,
  root: IAutoMovieVector3,
) => IWalkReachGround;

/*
 * A foot's claim on the pelvis at a second, from the prepared swings; none where
 * its stance claims.
 */
type IClaimOf = (
  claims: readonly IClaim[],
  foot: IWalkStepFootScheduled,
  current: IReachAt,
) => number | undefined;

/*
 * Prepare the settling of the pelvis at a second from the prepared swing claims.
 * Parameter context: What the settling reads of the walk's plan.
 * Parameter places: Each footfall's position among the ordered swings.
 * Returns: The settled pelvis and feet, from each swing's claim, in their order,
 * and then at a second.
 */
function prepareGround(
  context: IWalkLocomoteGroundContext,
  places: IWalkLocomoteSwingPlaces,
  pelvis: ReturnType<typeof prepareWalkReachPelvis>,
  settle: ReturnType<typeof prepareWalkReachGround>,
): (claims: readonly IClaim[]) => IGround {
  const left: IClaimOf = prepareClaimOf(context, places.left, "left");
  const right: IClaimOf = prepareClaimOf(context, places.right, "right");
  return (claims: readonly IClaim[]): IGround =>
    (t, feet, amount, hips, root): IWalkReachGround => {
      const frame: IWalkReachPelvis = pelvis(
        root,
        context.steps.yaw(t),
        hips,
        feet,
      );
      const current: IReachAt = { time: t, pelvis: frame };
      const ofLeft: number | undefined = left(claims, feet.left, current);
      const ofRight: number | undefined = right(claims, feet.right, current);
      return settle(
        root,
        frame,
        feet,
        {
          ...(ofLeft === undefined ? {} : { left: ofLeft }),
          ...(ofRight === undefined ? {} : { right: ofRight }),
        },
        // The forefoot rocker is a stepping foot's: it comes in with the gait and goes with it, so a walk stands flat where it starts and stops.
        WALK_LEG_ROCKER * amount,
        undefined,
        {},
        undefined,
        {},
        // The claims' rounding comes in with the gait too, so a walk opens on
        // the root of the stance it starts in.
        amount,
      );
    };
}

/*
 * A foot's claims on the pelvis.
 */
function prepareClaimOf(
  context: IWalkLocomoteGroundContext,
  places: readonly (number | undefined)[],
  side: AutoMovieHumanSide,
): IClaimOf {
  const flies: boolean = context.gait.swing > 1;
  const { support }: IWalkLocomoteGroundContext = context;
  const landings: readonly (number | undefined)[] | undefined =
    support?.lowering[side];
  return (
    claims: readonly IClaim[],
    foot: IWalkStepFootScheduled,
    current: IReachAt,
  ): number | undefined => {
    const swing: IWalkStepFootFlight | undefined = foot.swing;
    if (swing === undefined) return undefined;
    const place: number | undefined = places[swing.place];
    const claim: IClaim | undefined =
      place === undefined ? undefined : claims[place];
    if (flies)
      return prepared(claim?.flight, side, swing.off)(swing.u);
    if (swing.u < WALK_DESCENT_START) return undefined;
    // The airborne ankle does not lower its support. Transfer only the
    // lowering the landing foot actually needs at the instant of strike.
    if (landings !== undefined) {
      const weight: number = walkReachWeight(foot);
      const landing: number | undefined =
        weight === 0 ? 0 : landings[swing.place];
      if (landing === undefined)
        throw new Error(
          `walkSupportHeight: no ${side} footfall lands at ${swing.on} s.`,
        );
      return -WALK_REACH_CLAIM + weight * (landing + WALK_REACH_CLAIM);
    }
    const descent: NonNullable<IClaim["descent"]> = prepared(
      claim?.descent,
      side,
      swing.off,
    );
    return descent(
      swing.u,
      claim!.reaching(swing.u, current),
      -WALK_REACH_CLAIM,
    );
  };
}

/*
 * A swing's prepared constant.
 * Parameter value: The constant, if it is prepared.
 * Parameter side: The swinging foot.
 * Parameter off: The swing's toe-off.
 * Returns: Its constant.
 */
function prepared<T>(
  value: T | undefined,
  side: AutoMovieHumanSide,
  off: number,
): T {
  if (value === undefined)
    throw new Error(
      `walkLocomoteGround: the ${side} swing from ${off} s is not prepared.`,
    );
  return value;
}

/*
 * The lowering a swinging leg asks of the pelvis at a ratio of its swing for
 * the ankle the schedule swings there, read from the schedule alone so that it
 * needs no settled pelvis and every instant settles the same.
 * Parameter context: What the settling reads of the walk's plan.
 * Parameter swing: The swing.
 * Returns: The lowering, metres.
 */
function prepareReaching(
  context: IWalkLocomoteGroundContext,
  swing: IWalkLocomoteSwingsSwing,
  pelvis: ReturnType<typeof prepareWalkReachPelvis>,
): IReaching {
  const { side }: IWalkLocomoteSwingsSwing = swing;
  const scheduled: ReturnType<IWalkLocomoteGroundContext["scheduled"]> =
    context.scheduled(side, swing);
  return (
    u: number,
    current?: IReachAt,
    ankle?: IAutoMovieVector3,
  ): number => {
    const t: number = swing.off + u * (swing.on - swing.off);
    const frame: IWalkReachPelvis =
      current?.time === t
        ? current.pelvis
        : pelvis(context.root(t), context.steps.yaw(t), context.pelvis(t), {
            left: context.steps.foot("left", t),
            right: context.steps.foot("right", t),
          });
    return context.claim(
      frame.hips[side],
      ankle ?? scheduled(u).placement.ankle,
    );
  };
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
 * Parameter places: Each footfall's position among the ordered swings.
 * Returns: The settled pelvis at any second and the swings' settled ends.
 */
export function prepareWalkLocomoteGround(
  context: IWalkLocomoteGroundContext,
  swings: readonly IWalkLocomoteSwingsSwing[],
  places: IWalkLocomoteSwingPlaces,
): IWalkLocomoteGroundGround {
  const pelvis: ReturnType<typeof prepareWalkReachPelvis> =
    prepareWalkReachPelvis(context.body);
  const settle: ReturnType<typeof prepareWalkReachGround> =
    prepareWalkReachGround(context.body);
  const prepareOn: (claims: readonly IClaim[]) => IGround = prepareGround(
    context,
    places,
    pelvis,
    settle,
  );
  function prepareSettled(
    claims: readonly IClaim[],
  ): (t: number, root?: IAutoMovieVector3) => IWalkReachGround {
    const ground: IGround = prepareOn(claims);
    return (t, root = context.root(t)): IWalkReachGround => {
      const feet: Feet = {
        left: context.steps.foot("left", t),
        right: context.steps.foot("right", t),
      };
      const amount: number = context.steps.amount(t);
      return ground(
        t,
        feet,
        amount,
        context.pelvis(t, context.steps.phase(t), amount),
        root,
      );
    };
  }
  // In toe-off order, each swing's claim and its two stance ends, settled
  // under the swings before it.
  const taken: readonly ITaken[] = swings.reduce(
    (
      before: readonly ITaken[],
      swing: IWalkLocomoteSwingsSwing,
    ): readonly ITaken[] => {
      const settled: (t: number) => IWalkReachGround = prepareSettled(
        before.map(({ claim }: ITaken): IClaim => claim),
      );
      const tick: number = swing.off - WALK_TICK;
      const twice: number = swing.off - 2 * WALK_TICK;
      const left: IWalkFootEnd = settled(tick).stances[swing.side]().end;
      const earlier: IWalkFootEnd = settled(twice).stances[swing.side]().end;
      // A foot in flight bears nothing: it claims what its stance claimed
      // when it left and what the next claims when it lands, blended. What
      // its stance claimed is its settled stance's, a tick before the
      // toe-off as the swing departs from it (`walkSwing`): the schedule's
      // toe-off ankle stands below the heel the stance's rule raises, and
      // claimed from it the pelvis dropped at every toe-off.
      const reaching: IReaching = prepareReaching(context, swing, pelvis);
      const claim: IClaim = {
        reaching,
        flight:
          context.gait.swing > 1
            ? prepareRunStanceAirborne([
                reaching(0, undefined, left.ankle),
                reaching(1),
              ])
            : undefined,
        descent:
          context.gait.swing > 1 || context.support !== undefined
            ? undefined
            : prepareWalkDescentClaim(
                planWalkDescent((u: number): number => reaching(u)),
              ),
      };
      return [
        ...before,
        {
          claim,
          ends: [
            { side: swing.side, time: tick, foot: left },
            { side: swing.side, time: twice, foot: earlier },
          ],
        },
      ];
    },
    [],
  );
  const exact = prepareSettled(
    taken.map(({ claim }: ITaken): IClaim => claim),
  );
  function readGround(
    t: number,
    requested?: ReadonlySet<AutoMovieHumanSide>,
  ): IExactGround {
    const root: IAutoMovieVector3 = context.root(t);
    const ground: IWalkReachGround = exact(t, root);
    const left: IWalkReachStance | undefined = requested?.has("left")
      ? ground.stances.left()
      : undefined;
    const right: IWalkReachStance | undefined = requested?.has("right")
      ? ground.stances.right()
      : undefined;
    return {
      lowering: root.y - ground.root.y,
      stance: (side) => (side === "left" ? left : right) ?? ground.stances[side](),
    };
  }
  const reads: readonly IStanceReading[] = swings.flatMap(
    (swing: IWalkLocomoteSwingsSwing): IStanceReading[] => [
      { side: swing.side, time: swing.on },
      {
        side: swing.side === "left" ? "right" : "left",
        time: (swing.off + swing.on) / 2,
      },
    ],
  );
  const requested: Map<number, Set<AutoMovieHumanSide>> = new Map();
  for (const { time, side } of reads) {
    const sides: Set<AutoMovieHumanSide> | undefined = requested.get(time);
    if (sides === undefined) requested.set(time, new Set([side]));
    else sides.add(side);
  }
  const anchors: ReadonlyMap<number, IExactGround> = new Map(
    Array.from(requested, ([time, sides]) => [time, readGround(time, sides)] as const),
  );
  const ends: readonly IStanceEnd[] = [
    ...taken.flatMap((each: ITaken): readonly IStanceEnd[] => each.ends),
    ...reads.map(({ side, time }): IStanceEnd => ({
      side,
      time,
      foot: anchors.get(time)!.stance(side).end,
    })),
  ];
  const leftEnd: (t: number) => IWalkFootEnd = prepareEnd(ends, "left");
  const rightEnd: (t: number) => IWalkFootEnd = prepareEnd(ends, "right");

  // The lowering and each stance pitch keep their own adaptive trajectory
  // and share the exact ground at the contact seconds they have in common.
  const lowering = prepareWalkLocomoteLowering(
    context.steps.end,
    swings,
    context.rockers,
    context.body.measure.footLength,
    (t) => {
      const ground: IExactGround = anchors.get(t) ?? readGround(t);
      return {
        lowering: ground.lowering,
        pitch: (side) => ground.stance(side).pitch,
      };
    },
  );
  const placed: ReturnType<typeof prepareWalkLocomoteLoweringPlaced> =
    prepareWalkLocomoteLoweringPlaced(context, pelvis, settle);
  return {
    settle: (
      t: number,
      feet: Feet,
      amount: number = context.steps.amount(t),
      hips: Hips = context.pelvis(t, context.steps.phase(t), amount),
      film?: number,
    ): IWalkReachGround =>
      placed(t, feet, amount, hips, lowering.root(t)[0]!, lowering.pitches(t), film),
    end: (side: AutoMovieHumanSide, t: number): IWalkFootEnd =>
      side === "left" ? leftEnd(t) : rightEnd(t),
  };
}

/*
 * A swing taken in toe-off order.
 */
interface ITaken {
  /*
   * Its claim on the pelvis.
   */
  claim: IClaim;

  /*
   * Its foot's stance a tick and two ticks before it leaves.
   */
  ends: readonly IStanceEnd[];
}

/*
 * A foot's settled stance at a second.
 */
interface IStanceEnd extends IStanceReading {
  foot: IWalkFootEnd;
}

interface IStanceReading {
  side: AutoMovieHumanSide;
  time: number;
}

interface IExactGround {
  lowering: number;
  stance(side: AutoMovieHumanSide): IWalkReachStance;
}

/*
 * A foot's settled stances by the seconds they were settled at.
 */
function prepareEnd(
  ends: readonly IStanceEnd[],
  side: AutoMovieHumanSide,
): (t: number) => IWalkFootEnd {
  const own: readonly IStanceEnd[] = ends
    .filter((end: IStanceEnd): boolean => end.side === side)
    .sort((a: IStanceEnd, b: IStanceEnd): number => a.time - b.time);
  const after: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      own.length,
      (index: number): number => own[index]!.time,
    );
  return (t: number): IWalkFootEnd => {
    const end: IStanceEnd | undefined = own[after(t) - 1];
    if (end === undefined || end.time !== t)
      throw new Error(
        `walkLocomoteGround: no ${side} stance end is prepared at ${t} s.`,
      );
    return end.foot;
  };
}
