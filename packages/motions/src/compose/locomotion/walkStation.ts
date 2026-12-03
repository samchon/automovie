import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineRandom,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanFormation,
  IAutoMovieMotionHumanWalkGait,
  IAutoMovieMotionHumanWalkPace,
  IAutoMovieMotionHumanWalkStation,
  IAutoMovieRandom,
  IAutoMovieVector3,
} from "@automovie/interface";

import { WalkPath } from "./WalkPath";
import { prepareWalkPaced } from "./prepareWalkPaced";
import { HumanFormation } from "../../ensemble/internal/HumanFormation";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * A stepping plan walked to keep station on a moving point: a formation's slot,
 * a steered trajectory, or a person followed. While the point moves, the walker's
 * speed along its own way follows the point's, and once the point has stopped
 * it walks the rest of its way at its own pace.
 *
 * Followers match a leader's speed: the follower's acceleration is proportional
 * to the difference of the two speeds, `a = c (v_point - v_walker)` with `c` =
 * `GAIN` (Rio, Rhea and Warren 2014, J Vis 14(2):4, Table 1; fitted between 1
 * and 4 m of gap). Formations are kept the same way, each member steering to
 * its own place relative to a reference (Balch and Arkin 1998; Reynolds 1999's
 * offset pursuit), so a slot is followed as a leader is. A walker sets off as
 * the point does, slows where it slows and stands while it stands, and after a
 * change of the point's speed by `dv` the gap has changed by `dv / c`. The law
 * holds the gap, it does not close it: what is left of the way when the point
 * has stopped, or from the place where the plan's own stop begins, is walked on
 * the plan's own clock, whose rate comes to 1 by the same first-order law, so
 * the walker stops as its own gait stops.
 *
 * The point's speed is the length it travels between readings `STEP` apart, and
 * no more than `FASTEST` times the gait's own cruising speed is matched: a
 * walker that cannot keep up falls behind and arrives after it. The plan's way
 * is the length its root travels, read at `SAMPLES` instants; its cruising
 * speed is the median of the speeds between them. A point that does not move
 * leaves the plan as it is. The plan's clock slows with the speed, so a slower
 * walker steps as long and less often, and one whose point pauses holds its
 * stride where it is.
 * Parameter plan: The walker's stepping plan at its own pace, laid along the
 * point's way.
 * Parameter where: Where the point is at a film second.
 * Parameter start: The film second the walker's plan begins.
 * Parameter rests: The film second the point comes to rest.
 * Returns: The plan at the point's speed.
 * When the clock would need more than `TICKS` entries, a
 * station kept past the longest walk timed.
 */
export function prepareWalkStation(
  plan: IWalkStationPlan,
  where: (t: number) => IAutoMovieVector3,
  start: number,
  rests: number,
): IWalkStationPlan {
  // The point's speed between readings.
  const count: number = Math.ceil((rests - start) / WALK_STATION_STEP);
  if (count < 1) return plan;
  const step: number = (rests - start) / count;
  const speeds: number[] = [];
  let before: IAutoMovieVector3 = where(start);
  let led: number = 0;
  for (let i: number = 1; i <= count; ++i) {
    const now: IAutoMovieVector3 = where(start + i * step);
    const length: number = Math.hypot(now.x - before.x, now.z - before.z);
    speeds.push(length / step);
    led += length;
    before = now;
  }
  if (led < 1e-6) return plan;

  // The plan's way: the length its root has travelled at each sampled second.
  let horizontal: WalkStationHorizontalRoot | undefined = plan.horizontalRoot;
  if (horizontal === undefined) {
    const root: IAutoMovieMotionHumanActionPlan.Read =
      plan.preparePosture?.(["root"]) ?? plan.posture;
    horizontal = (t: number): WalkStationHorizontalPoint => root(t).root;
  }
  const way: readonly IStretch[] = prepareWay(plan.end, horizontal);
  const whole: number = way[way.length - 1]!.to;
  if (whole < 1e-9) return plan;
  const cruise: number = way
    .map(({ rate }: IStretch): number => rate)
    .sort((a: number, b: number): number => a - b)[way.length >> 1]!;

  // Where the plan's own stop begins: the end of its last stretch at cruising speed.
  let brake: number = whole;
  for (let i: number = way.length; i >= 1; --i)
    if (way[i - 1]!.rate >= WALK_STATION_CRUISE * cruise) {
      brake = way[i - 1]!.to;
      break;
    }
  const secondAt: (length: number) => number = prepareSecondAt(way);

  // The walker's speed follows the point's while it moves and the plan's own stop has not begun.
  const tick: number = WALK_STATION_TICK;
  const decay: number = Math.exp(-WALK_STATION_GAIN * tick);
  const clock: number[] = [0];
  let travelled: number = 0;
  let speed: number = 0;
  for (
    let t: number = 0;
    t < rests - start && travelled < brake && clock.length < WALK_STATION_TICKS;
    t += tick
  ) {
    const asked: number = Math.min(
      WALK_STATION_FASTEST * cruise,
      speeds[Math.min(count - 1, Math.floor(t / step))]!,
    );
    travelled +=
      asked * tick + ((speed - asked) * (1 - decay)) / WALK_STATION_GAIN;
    speed = asked + (speed - asked) * decay;
    clock.push(secondAt(Math.min(travelled, whole)));
  }

  // The rest of the way on the plan's own clock, its rate coming to 1 from the rate the speed has here.
  let planned: number = clock[clock.length - 1]!;
  const own: number =
    way[
      Math.min(
        WALK_STATION_SAMPLES - 1,
        Math.floor((planned / plan.end) * WALK_STATION_SAMPLES),
      )
    ]!.rate;
  let pace: number =
    own > 1e-6 ? Math.min(WALK_STATION_FASTEST, speed / own) : 1;
  while (planned < plan.end - 1e-9 && clock.length < WALK_STATION_TICKS) {
    planned += tick + ((pace - 1) * (1 - decay)) / WALK_STATION_GAIN;
    pace = 1 + (pace - 1) * decay;
    clock.push(Math.min(plan.end, planned));
  }

  // A clock that ran out of entries before the plan's end would jump to it.
  if (planned < plan.end - 1e-9)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "station.until",
      value: rests,
      feasible: null,
      reason: `the station keeps the walker for longer than ${(WALK_STATION_TICKS * tick).toFixed(0)} s, the longest a walk is timed for`,
      fix: "end the station sooner, or split the walk",
    });
  clock[clock.length - 1] = plan.end;
  return prepareWalkPaced(plan, tick, clock);
}

/*
 * A stretch of a plan's way between two of its sampled seconds.
 */
interface IStretch {
  /*
   * Its first second.
   */
  start: number;

  /*
   * Its last.
   */
  end: number;

  /*
   * The length travelled at its first second, metres.
   */
  from: number;

  /*
   * The length travelled at its last.
   */
  to: number;

  /*
   * Its speed, metres per second.
   */
  rate: number;
}

/*
 * The stretches of a plan's way.
 */
function prepareWay(
  duration: number,
  rootAt: WalkStationHorizontalRoot,
): readonly IStretch[] {
  const way: IStretch[] = [];
  let start: number = 0;
  let from: number = 0;
  let root: WalkStationHorizontalPoint = rootAt(0);
  for (let i: number = 1; i <= WALK_STATION_SAMPLES; ++i) {
    const end: number = (i / WALK_STATION_SAMPLES) * duration;
    const now: WalkStationHorizontalPoint = rootAt(end);
    const to: number = from + Math.hypot(now.x - root.x, now.z - root.z);
    way.push({ start, end, from, to, rate: (to - from) / (end - start) });
    root = now;
    start = end;
    from = to;
  }
  return way;
}

/*
 * The second at which a plan has travelled a length.
 */
function prepareSecondAt(
  way: readonly IStretch[],
): (length: number) => number {
  const reached: (length: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
      way.length - 1,
      (index: number): number => way[index]!.to,
    );
  return (length: number): number => {
    const { start, end, from, to }: IStretch = way[reached(length)]!;
    const span: number = to - from;
    return (
      start +
      (span < 1e-12 ? 0 : Math.min(1, (length - from) / span)) * (end - start)
    );
  };
}

/*
 * Constants of walkStation.
 */

/*
 * The world axes which contribute to travelled ground distance.
 */
export type WalkStationHorizontalPoint = Pick<
  IAutoMovieVector3,
  "x" | "z"
>;

/*
 * Read the displayed root's horizontal coordinates at an action-local second.
 */
export type WalkStationHorizontalRoot = (
  t: number,
) => WalkStationHorizontalPoint;

/*
 * The placed walking plan, with its exact horizontal-only projection when
 * available.
 */
export interface IWalkStationPlan extends IAutoMovieMotionHumanActionPlan {
  /*
   * The same horizontal coordinates that a root posture request would read.
   */
  horizontalRoot?: WalkStationHorizontalRoot;
}

/*
 * The gain of speed matching, per second: a follower's acceleration per unit
 * of speed difference from the leader (Rio, Rhea and Warren 2014, J Vis
 * 14(2):4, Table 1).
 */
export const WALK_STATION_GAIN: number = 1.87;

/*
 * The most of its gait's cruising speed a follower matches (provisional:
 * beyond it a walk would have to become a run).
 */
export const WALK_STATION_FASTEST: number = 1.5;

/*
 * Seconds between two readings of the point's place (provisional: a few
 * readings a step).
 */
export const WALK_STATION_STEP: number = 0.25;

/*
 * Seconds between two entries of the follower's clock (provisional: under a
 * film frame).
 */
export const WALK_STATION_TICK: number = 0.02;

/*
 * The most entries a clock holds: ten minutes of them, which no shot reaches.
 */
export const WALK_STATION_TICKS: number = 30_000;

/*
 * Instants of the plan at which its way is read (provisional: a step is read
 * several times over).
 */
export const WALK_STATION_SAMPLES: number = 80;

/*
 * The share of its cruising speed under which the plan is taken to be
 * stopping (provisional).
 */
export const WALK_STATION_CRUISE: number = 0.9;

/*
 * The fastest a member's dress deviation swings, hertz (provisional: once in
 * about two strides of a march at quick time).
 */
export const WALK_STATION_DRESS_FREQUENCY: number = 0.25;

/*
 * Metres between two kept corners of a slot's way handed to the stepping plan
 * (provisional: about a stride, so no corner falls within one step of the
 * last).
 */
export const WALK_STATION_SPACING: number = 1;
export interface IWalkStationWalkStationPointDress {
  bound: number;
  seed: string;
}

/*
 * A walk's context with a station resolved into its way: `to` the slot where
 * the frame comes to rest and `via` the slot's way from the action's start,
 * its corners kept `SPACING` apart. A context without a station is returned
 * as it is.
 * Parameter context: The walk's context.
 * Returns: The context the stepping plan reads.
 * When the station ends before the action starts, or a
 * guide frame's station names no end.
 */
export function walkStationResolve<
  P extends IAutoMovieMotionHumanWalkStation.IStationed,
>(
  context: IAutoMovieMotionHumanActionContext<P>,
): IAutoMovieMotionHumanActionContext<P> {
  const station: IAutoMovieMotionHumanFormation.IStation | undefined =
    context.params.station;
  if (station === undefined) return context;
  const { offset: start }: IAutoMovieMotionHumanActionContext<P> = context;
  const end: number = walkStationRests(context, station);
  // The slot's way at the formation's sampling, each point the member's dressed place there.
  const point: (t: number) => IAutoMovieVector3 = prepareWalkStationPoint(
    context,
    station,
  );
  const samples: IAutoMovieMotionHumanFormation.ISample[] = [];
  const count: number =
    end > start
      ? Math.ceil((end - start) / HumanFormation.SAMPLE - 1e-9)
      : 0;
  for (let k: number = 0; k <= count; ++k) {
    const t: number =
      k === count ? Math.max(start, end) : start + k * HumanFormation.SAMPLE;
    samples.push({ time: t, ...point(t) });
  }
  const last: IAutoMovieMotionHumanFormation.ISample =
    samples[samples.length - 1]!;
  const via: IAutoMovieVector3[] = [];
  let kept: IAutoMovieVector3 = context.entry.posture.root;
  for (const s of samples.slice(0, -1))
    if (
      Math.hypot(s.x - kept.x, s.z - kept.z) >= WALK_STATION_SPACING &&
      Math.hypot(last.x - s.x, last.z - s.z) >= WALK_STATION_SPACING
    ) {
      kept = { x: s.x, y: 0, z: s.z };
      via.push(kept);
    }
  return {
    ...context,
    params: {
      ...context.params,
      to: { x: last.x, y: 0, z: last.z },
      ...(via.length === 0 ? {} : { via }),
    },
  };
}

/*
 * The film second a walk's station ends: its `until`, or its frame's rest.
 * Parameter context: The walk's context.
 * Parameter station: The station.
 * Returns: The second.
 * When a fixed or guide frame's station names no end,
 * or it ends before the action starts.
 */
export function walkStationRests(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanWalkStation.IStationed>,
  station: IAutoMovieMotionHumanFormation.IStation,
): number {
  const end: number | null =
    station.end ?? HumanFormation.prepare(station.formation).end;
  if (end === null && station.formation.frame.kind === "fixed")
    return context.offset;
  if (end === null)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "station.until",
      value: undefined,
      reason:
        "the station follows a guide, whose rest only the guide's own actions decide",
      fix: "give the station the film second it ends (until)",
    });
  if (end < context.offset)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "station.until",
      value: end,
      feasible: {
        kind: "range",
        minimum: context.offset,
        maximum: null,
        unit: "s",
      },
      reason: `the station ends at ${end.toFixed(3)} s, before the walk starts at ${context.offset.toFixed(3)} s`,
      fix: "start the walk before its station ends, or end the station later",
    });
  return end;
}

/*
 * A cadenced walk's way on its station: the share of its way its pelvis has
 * gone at each second of the walk, where the slot then projects onto that way
 * (its nearest point, as path following reads a target), never going back. A
 * gait whose cadence is called keeps its count, so it keeps its place by the
 * length of its steps (`WalkPace`'s way set from outside), as a drilled
 * soldier lengthens or shortens his pace to keep his dressing: it marks time
 * while the slot stands, steps short while the frame gathers speed and on the
 * inner flank of a wheel, and halts as the slot halts.
 *
 * The way is the stepping plan's own, from the feet's midpoint through the
 * resolved `via` to `to`, so a slot that swings round a corner the way cuts
 * holds the walker where it is rather than stretching every step. The slot is
 * read every `TICK`, and the pelvis goes no faster than `FASTEST` times the
 * walk's cruising speed: a walker who cannot keep up falls behind and closes
 * up once the slot slows or stops, and walks what is left once it rests.
 * Nothing when the gait draws its own tempo (`walkStation` keeps its station
 * by speed matching), when the walk keeps no station, or when the slot does
 * not move.
 * Parameter context: The walk's context, its station resolved.
 * Parameter gait: Whether the gait's cadence is called.
 * Parameter cruise: The walk's cruising speed, m/s.
 * Returns: The way to hand to the stepping plan, or nothing.
 */
export function walkStationCadenced(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanWalkStation.IStationed>,
  gait: Pick<IAutoMovieMotionHumanWalkGait, "called">,
  cruise: number,
): Pick<IAutoMovieMotionHumanWalkPace.IProps, "travel"> {
  const station: IAutoMovieMotionHumanFormation.IStation | undefined =
    context.params.station;
  if (station === undefined || gait.called !== true) return {};
  const { offset: start }: Pick<IAutoMovieMotionHumanActionContext, "offset"> = context;
  const span: number = walkStationRests(context, station) - start;
  if (span <= 0) return {};

  // The plan's own way, as the stepping plan lays it: from the feet's midpoint through `via` to `to`.
  const feet: IAutoMovieMotionHumanActionContext["entry"]["feet"] =
    context.entry.feet;
  const way: WalkPath = new WalkPath(
    [
      {
        x: (feet.left.ankle.x + feet.right.ankle.x) / 2,
        y: 0,
        z: (feet.left.ankle.z + feet.right.ankle.z) / 2,
      },
      ...(context.params.via ?? []),
      context.params.to,
    ].map(
      (q: IAutoMovieVector3): IAutoMovieVector3 => ({ x: q.x, y: 0, z: q.z }),
    ),
  );
  if (way.length < 1e-6) return {};
  const where: (t: number) => IAutoMovieVector3 = prepareWalkStationPoint(
    context,
    station,
  );
  const begins: IAutoMovieVector3 = where(start);
  const ends: IAutoMovieVector3 = where(start + span);
  if (Math.hypot(ends.x - begins.x, ends.z - begins.z) < 1e-6) return {};

  // The walker's ratio: where the slot projects onto the way, never back, no faster than it can step.
  const rate: number = (WALK_STATION_FASTEST * cruise) / way.length;
  const ratios: number[] = [0];
  for (
    let k: number = 1;
    ratios[k - 1]! < 1 - 1e-9 && k < WALK_STATION_TICKS;
    ++k
  ) {
    const slot: number =
      way.nearest(where(start + Math.min(span, k * WALK_STATION_TICK))) /
      way.length;
    const before: number = ratios[k - 1]!;
    ratios.push(
      k * WALK_STATION_TICK >= span
        ? Math.min(1, before + rate * WALK_STATION_TICK)
        : Math.max(before, Math.min(slot, before + rate * WALK_STATION_TICK)),
    );
  }
  return { travel: prepareTravel(ratios) };
}

/*
 * The ratio of its way a walker has gone at a second, from its ratio at each
 * tick.
 */
function prepareTravel(ratios: readonly number[]): (t: number) => number {
  return (t: number): number => {
    const entry: number = Math.max(0, t / WALK_STATION_TICK);
    const i: number = Math.floor(entry);
    if (i >= ratios.length - 1) return 1;
    return ratios[i]! + (ratios[i + 1]! - ratios[i]!) * (entry - i);
  };
}

/*
 * The point a walk's station keeps at a film second: its slot, moved by the
 * member's slow dress deviation when the station carries one.
 * Parameter context: The walk's context.
 * Parameter station: The station.
 * Returns: The slot's floor point at a second.
 */
export function prepareWalkStationPoint(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanWalkStation.IStationed>,
  station: IAutoMovieMotionHumanFormation.IStation,
): (t: number) => IAutoMovieVector3 {
  const read: IAutoMovieMotionHumanFormation.Reader = (
    subject: string,
    t: number,
  ): IAutoMovieMotionHumanActionContext.IRoot =>
    context.performer(subject).root(t);
  const prepared: HumanFormation.IPrepared = HumanFormation.prepare(
    station.formation,
  );
  const dress: IWalkStationWalkStationPointDress | undefined = station.dress;
  if (dress === undefined || dress.bound <= 0) {
    const slot: ReturnType<typeof prepared.slot> = prepared.slot(station.slot);
    return (t: number): IAutoMovieVector3 => slot(t, read).at;
  }

  // A slow deviation from the slot along each of the frame's axes, smooth and zero where the station begins and ends (`seededSmoothNoise`), swinging at most `DRESS_FREQUENCY` hertz.
  const local: IAutoMovieMotionHumanFormation.ILocal = HumanFormation.local(
    station.formation,
    station.slot,
  );
  const { offset: start }: Pick<IAutoMovieMotionHumanActionContext, "offset"> = context;
  const span: number = Math.max(
    walkStationRests(context, station) - start,
    1e-6,
  );
  const random: IAutoMovieRandom = AutoMovieEngineRandom.createRandom(
    dress.seed,
  );
  const lateral: (ratio: number) => number =
    AutoMovieEngineMotionSampling.prepareSeededSmoothNoise(
      random.stream("lateral"),
      span,
      WALK_STATION_DRESS_FREQUENCY,
    );
  const depth: (ratio: number) => number =
    AutoMovieEngineMotionSampling.prepareSeededSmoothNoise(
      random.stream("depth"),
      span,
      WALK_STATION_DRESS_FREQUENCY,
    );
  return (t: number): IAutoMovieVector3 => {
    const u: number = (t - start) / span;
    return HumanFormation.place(prepared.frame(t, read), {
      lateral: local.lateral + dress.bound * lateral(u),
      depth: local.depth + dress.bound * depth(u),
    });
  };
}
