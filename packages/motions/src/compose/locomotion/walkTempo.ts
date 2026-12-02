import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";
import type { IWalkStationPlan } from "./walkStation";
import type { WalkStationHorizontalPoint } from "./walkStation";

/*
 * A stepping plan with its steps taken a little unevenly in time, as a person's
 * are: each step, from one heel strike to the next, lasts its planned time
 * stretched or shrunk by its own small share.
 *
 * A healthy adult's stride time varies by 1 to 3 % from stride to stride
 * (Hausdorff, as the travel family's acceptance cites it), so a gait whose
 * every step lasts exactly as long as the last reads as a machine's. The
 * footprints, the path and the poses are the plan's own: only the film second
 * at which the body passes each of them moves. Within a step the plan's clock
 * runs at `1 + k sin^2(pi u)` of the film's, `u` the share of the step gone,
 * with `k` chosen so the step's planned time is covered in its stretched time.
 * That rate is 1 at every heel strike, so the body's velocity is continuous
 * across them. Before the first strike and after the last the two clocks run
 * alike.
 * Parameter plan: The stepping plan; its heel strikes are the events named
 * `leftHeelStrike<n>` and `rightHeelStrike<n>`.
 * Parameter stretch: The share by which step `index`, from 0, lasts longer than
 * planned; negative for shorter. With the limp's share added, it is held
 * within `walkTempo.HOLD` either way.
 * Parameter limp: A limp, when the gait has one: each step standing on the spared
 * leg (the one whose heel strike begins it) is cut short by the share and
 * each step standing on the other drawn out by it.
 * Returns: The plan on the uneven clock, with its duration, events, contact
 * windows and decisive instant moved to their film seconds; the plan itself
 * when it names fewer than two heel strikes.
 */
export function walkTempo(
  plan: IWalkStationPlan,
  stretch: (index: number) => number,
  limp?: IWalkTempoLimp,
): IWalkStationPlan {
  return warped(
    plan,
    (index: number, planned: number, side: AutoMovieHumanSide): number =>
      planned *
      (1 +
        Math.max(
          -WALK_TEMPO_HOLD,
          Math.min(
            WALK_TEMPO_HOLD,
            stretch(index) +
              (limp === undefined
                ? 0
                : side === limp.side
                  ? -limp.share
                  : limp.share),
          ),
        )),
  );
}

/*
 * The heel strikes a stepping plan names and the time warp that sends them to
 * given seconds, companions of walkTempo.
 */

/*
 * The most a drawn variability stretches or shrinks a step's planned time,
 * and the most a beat's period may differ from the gait's own step, as a
 * share of it: beyond it the gait the footprints were planned at no longer
 * describes the steps. A fifth either way spans the paced tempi walkers
 * synchronise their steps to: 22.5 % faster than the preferred step rate
 * (Leow, Parrott and Grahn 2014, Front Hum Neurosci 8:811, metronome and
 * music cueing) and 0.9 to 1.1 of it (Brain Sci 2020, 10:273); its symmetric
 * rounding is provisional. A single entrained step may depart further while
 * phase correction draws its strike onto a beat; the warp stays increasing up
 * to a step twice its planned time.
 */
export const WALK_TEMPO_HOLD: number = 0.2;

/*
 * A heel strike of a plan.
 */
export interface IWalkTempoStrike {
  /*
   * Seconds of the plan.
   */
  time: number;

  /*
   * The striking foot.
   */
  side: AutoMovieHumanSide;
}

/*
 * The two directions of the same continuous gait clock.
 */
export interface IWalkTempoClock {
  /*
   * Convert film-local seconds to stepping-plan seconds.
   */
  toPlan: (t: number) => number;

  /*
   * Convert stepping-plan seconds to film-local seconds.
   */
  toFilm: (t: number) => number;
}

type WalkTempoRead = (
  ...args: [...Parameters<IAutoMovieMotionHumanActionPlan["posture"]>, film?: number]
) => ReturnType<IAutoMovieMotionHumanActionPlan["posture"]>;

/** A nominal stepping plan whose station can read the paired film second. */
export interface IWalkTempoPlan extends IWalkStationPlan {
  posture: WalkTempoRead;
  preparePosture?: (
    channels: Parameters<NonNullable<IWalkStationPlan["preparePosture"]>>[0],
  ) => WalkTempoRead;
  horizontalRoot?: (t: number, film?: number) => WalkStationHorizontalPoint;
}

/*
 * The warp shared by the drawn and the entrained clocks.
 * Parameter plan: The stepping plan.
 * Parameter length: Each step's film seconds from its index, its planned seconds
 * and the foot whose strike begins it; above zero and under twice the planned
 * seconds.
 * Returns: The plan on the warped clock, or the plan itself when it names fewer
 * than two heel strikes.
 */
function warped(
  plan: IWalkStationPlan,
  length: (index: number, planned: number, side: AutoMovieHumanSide) => number,
): IWalkStationPlan {
  const clock: IWalkTempoClock | undefined = makeClock(
    walkTempoStrikes(plan),
    length,
  );
  return clock === undefined ? plan : retimeWalk(plan, clock);
}

/*
 * Prepare the monotone two-way clock over a sequence of heel strikes.
 */
function makeClock(
  struck: readonly IWalkTempoStrike[],
  length: (index: number, planned: number, side: AutoMovieHumanSide) => number,
): IWalkTempoClock | undefined {
  if (struck.length < 2) return undefined;

  // Each step's planned span, its stretched span on the film's clock and the rate's amplitude that covers one in the other: the rate `1 + k sin^2(pi u)` integrates to `1 + k / 2` over a step, so `k = 2 (planned / lasts - 1)`.
  const steps: IMakeClockStepsItem[] = [];
  const first: IWalkTempoStrike = struck[0]!;
  let film: number = first.time;
  let last: IWalkTempoStrike = first;
  for (const [index, strike] of struck.slice(1).entries()) {
    const planned: number = strike.time - last.time;
    const lasts: number = length(index, planned, last.side);
    steps.push({
      plan: last.time,
      film,
      amplitude: 2 * (planned / lasts - 1),
      halfPlan: planned / 2,
      midRate: (2 * planned - lasts) / lasts,
      lasts,
    });
    film += lasts;
    last = strike;
  }
  const start: number = first.time;
  const end: IMakeClockEnd = { plan: last.time, film };

  // The step a second falls in, on either clock: the last one that has begun.
  const begunOnFilm: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      steps.length,
      (index: number): number => steps[index]!.film,
    );
  const begunOnPlan: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      steps.length,
      (index: number): number => steps[index]!.plan,
    );
  function toPlan(t: number): number {
    if (t <= start) return t;
    if (t >= end.film) return end.plan + (t - end.film);
    const step: IMakeClockStepsItem = steps[begunOnFilm(t) - 1]!;
    return (
      step.plan +
      step.lasts *
        stepProgress(step.amplitude, (t - step.film) / step.lasts)
    );
  }

  function toFilm(t: number): number {
    if (t <= start) return t;
    if (t >= end.plan) return end.film + (t - end.plan);
    const step: IMakeClockStepsItem = steps[begunOnPlan(t) - 1]!;
    if (t === step.plan) return step.film;
    const elapsed: number = t - step.plan;
    return step.film + invertStep(step, elapsed);
  }
  return { toPlan, toFilm };
}

/** Plan time elapsed within a step, in units of the film step duration. */
function stepProgress(amplitude: number, u: number): number {
  return u + amplitude * (u / 2 - Math.sin(2 * Math.PI * u) / (4 * Math.PI));
}

/** The film seconds elapsed at a plan second strictly between two strikes. */
function invertStep(step: IMakeClockStepsItem, elapsed: number): number {
  const { amplitude, halfPlan, midRate, lasts }: IMakeClockStepsItem = step;
  if (amplitude === 0) return elapsed;
  const target: number = (elapsed - halfPlan) / lasts;
  const tolerance: number = WALK_TEMPO_TIME_RESOLUTION / lasts;
  const minimumRate: number = Math.min(1, midRate);
  let low: number = -0.5;
  let high: number = 0.5;
  let u: number = 0;
  let delta: number = 1;
  let previousDelta: number = delta;
  // Ruckig's safe Newton interval update (Lars Berscheid, MIT):
  // https://github.com/pantor/ruckig/blob/14c9814ff00e683daa3877028b422411d2264653/include/ruckig/roots.hpp#L343
  for (;;) {
    // Center the integral at its midpoint so an almost stationary step
    // can resolve nearby times without subtracting two half-step values.
    const gone: number =
      midRate * u - (amplitude / 2) * (u - Math.sin(2 * Math.PI * u) / (2 * Math.PI));
    const residual: number = gone - target;
    // A positive lower bound on the rate converts plan residual to film error.
    if (Math.abs(residual) <= minimumRate * tolerance) return (u + 0.5) * lasts;
    if (residual < 0) low = u;
    else high = u;
    const half: number = (high - low) / 2;
    const middle: number = low + half;
    if (half <= tolerance || middle === low || middle === high)
      return (middle + 0.5) * lasts;
    const rate: number = midRate - amplitude * Math.sin(Math.PI * u) ** 2;
    const correction: number = residual / rate;
    const next: number = u - correction;
    const bisect: boolean =
      next <= low || next >= high || 2 * Math.abs(correction) > previousDelta;
    previousDelta = delta;
    delta = bisect ? half : Math.abs(correction);
    u = bisect ? middle : next;
  }
}

/** Film time resolution for cue placement, matching the editorial clock. */
const WALK_TEMPO_TIME_RESOLUTION: number = 1e-9;

/*
 * Prepare the pose, events and contacts sent through the same clock.
 */
export function retimeWalk(
  plan: IWalkTempoPlan,
  clock: IWalkTempoClock,
): IWalkStationPlan {
  const { toPlan, toFilm }: IWalkTempoClock = clock;
  const duration: number = toFilm(plan.end);
  const planned: number = plan.end;
  function retimed(ratio: number): number {
    return toFilm(ratio * planned) / duration;
  }
  const source: IWalkTempoPlan["horizontalRoot"] = plan.horizontalRoot;
  function filmTime(t: number): number {
    return Math.min(duration, Math.max(0, t));
  }
  return {
    ...plan,
    end: duration,
    events: plan.events.map(
      (e: IAutoMovieMotionEvent): IAutoMovieMotionEvent => ({
        ...e,
        ratio: retimed(e.ratio),
      }),
    ),
    contacts: plan.contacts.map(
      (
        c: IAutoMovieMotionHumanContactWindow,
      ): IAutoMovieMotionHumanContactWindow => ({
        ...c,
        start: retimed(c.start),
        end: retimed(c.end),
      }),
    ),
    // The contact is one of the events, moved with them.
    ...(plan.contact === undefined ? {} : { contact: plan.contact }),
    ...(source === undefined
      ? {}
      : {
          horizontalRoot: (t: number): WalkStationHorizontalPoint => {
            const film: number = filmTime(t);
            return source(toPlan(film), film);
          },
        }),
    ...prepareWalkClockPosture(plan, toPlan, filmTime),
  };
}

/*
 * Apply the same clock to the full and selectively prepared posture readers.
 */
export function prepareWalkClockPosture(
  plan: Pick<IWalkTempoPlan, "posture" | "preparePosture">,
  sourceTime: (t: number) => number,
  filmTime?: (t: number) => number,
): Pick<IAutoMovieMotionHumanActionPlan, "posture" | "preparePosture"> {
  function onClock(source: WalkTempoRead): IAutoMovieMotionHumanActionPlan.Read {
    return filmTime === undefined
      ? (t, projection, evaluation) =>
          source(sourceTime(t), projection, evaluation)
      : (t, projection, evaluation) => {
          const film: number = filmTime(t);
          return source(sourceTime(film), projection, evaluation, film);
        };
  }
  return {
    posture: onClock(plan.posture),
    ...(plan.preparePosture === undefined
      ? {}
      : {
          preparePosture: (channels) => onClock(plan.preparePosture!(channels)),
        }),
  };
}

interface IWalkTempoLimp { side: AutoMovieHumanSide; share: number }

interface IMakeClockEnd { plan: number; film: number }

interface IMakeClockStepsItem {
  plan: number;
  film: number;
  amplitude: number;
  halfPlan: number;
  midRate: number;
  lasts: number;
}

/*
 * The heel strikes a plan names (`leftHeelStrike<n>`, `rightHeelStrike<n>`),
 * in time order.
 * Parameter plan: The stepping plan.
 * Returns: Its strikes.
 */
export function walkTempoStrikes(
  plan: Pick<IAutoMovieMotionHumanActionPlan, "end" | "events">,
): IWalkTempoStrike[] {
  return plan.events
    .filter((e: IAutoMovieMotionEvent): boolean =>
      /HeelStrike\d+$/.test(e.name),
    )
    .map(
      (e: IAutoMovieMotionEvent): IWalkTempoStrike => ({
        time: e.ratio * plan.end,
        side: e.name.startsWith("left") ? "left" : "right",
      }),
    )
    .sort((a: IWalkTempoStrike, b: IWalkTempoStrike): number => a.time - b.time);
}

/*
 * Prepare the entrained clock before playback or footprint placement. The
 * first strike retains its original time. Each subsequent step takes the
 * interval between its supplied strikes, with a rate of one at either
 * boundary so velocities agree across steps.
 * Parameter planned: The nominal sequence of heel strikes.
 * Parameter times: Their entrained film-local seconds. If an endpoint has no
 * given time, keep the planned step.
 * Returns: Both maps of the clock, or nothing for fewer than two strikes.
 * When an entrained interval is at most zero or at least
 * twice the planned interval; the warp would stop or reverse.
 */
export function walkTempoEntrainment(
  planned: readonly IWalkTempoStrike[],
  times: readonly number[],
): IWalkTempoClock | undefined {
  return makeClock(planned, (index: number, planned: number): number => {
    const given: number | undefined = times[index + 1];
    const before: number | undefined = times[index];
    if (given === undefined || before === undefined) return planned;
    const lasts: number = given - before;
    if (lasts <= 0 || lasts >= 2 * planned)
      throw new Error(
        `An entrained step of ${lasts.toFixed(3)} s cannot carry its planned ${planned.toFixed(3)} s without running backwards`,
      );
    return lasts;
  });
}
