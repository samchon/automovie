import type { IAutoMovieStagedCurve, IAutoMovieStagingResult } from "@automovie/interface";

import type { IBaseTrack } from "./IBaseTrack";
import type { IBaseUse } from "./IBaseUse";
import type { ICurveKnot } from "./ICurveKnot";
import type { IPacedWay } from "./IPacedWay";
import { addCurves } from "./addCurves";
import { chainCurves } from "./chainCurves";
import { cutCurve } from "./cutCurve";
import { foldCurve } from "./foldCurve";
import { joinUses } from "./joinUses";
import { knotCurve } from "./knotCurve";
import { pacedWay } from "./pacedWay";
import { readKnot } from "./readKnot";
import { refuseLeastWork } from "./refuseLeastWork";
import { runOut } from "./runOut";

/**
 * Lay one coordinate, or the place or the attitude of a root, through all its bases.
 *
 * Its state goes from each base to the next one. What the state and a base differ in, in
 * value and rate, runs out in one cubic beside the base: over its ramp, or up to its next
 * key without one. Between two bases the coordinate comes to rest and keeps its value.
 *
 * @returns Its curve, or its value when it never moves. `null` when nothing states one.
 */
export function layTrack(track: IBaseTrack): IAutoMovieStagingResult<IAutoMovieStagedCurve | Float64Array | null> {
  const { kind, life, acceleration } = track;
  const uses: readonly IBaseUse[] = joinUses(track.uses);
  const parts: IAutoMovieStagedCurve[] = [];
  let state: ICurveKnot | null =
    track.value === null ? null : { second: life.start, value: track.value, rate: track.rate ?? track.value.map(zero) };
  // What the coordinate goes on doing by itself from `state` on, or `null` when it rests.
  let going: IAutoMovieStagedCurve | null = goOn(kind, state, acceleration, (uses[0]?.interval.start ?? life.end) - life.start);

  for (const [index, use] of uses.entries()) {
    const next: IBaseUse | undefined = uses[index + 1];
    if (next !== undefined && next.interval.start < use.interval.end && next.ramp === 0) return refuseTwice(track, use, next);
    const start: number = Math.max(life.start, use.interval.start);
    const until: number = Math.min(life.end, use.interval.end, next?.interval.start ?? Infinity);
    if (until <= start) continue;

    if (going !== null && state !== null && start > state.second) {
      parts.push(cutCurve(going, state.second, start));
      state = readKnot(going, start, "left");
    }
    const turned: IBaseUse = kind === "attitude" && state !== null ? turnUse(use, state) : use;
    const there: ICurveKnot | null = state;
    const paced: IAutoMovieStagingResult<IPacedWay> = pacedWay(
      turned,
      // A base that takes over by a ramp keeps its own form, and the ramp takes up the rate that is there.
      there === null || use.ramp > 0 ? use.keys[0]!.value.map(zero) : there.rate,
    );
    if (!paced.success) return paced;
    const { knots, last } = paced.value;
    const end: ICurveKnot = knots.at(-1)!;
    const tail: IAutoMovieStagedCurve | null = goOn(kind, end, acceleration, last ?? until - end.second);
    const strips: IAutoMovieStagedCurve[] = [];
    if (knots.length > 1) strips.push(knotCurve(kind, knots));
    if (tail !== null) strips.push(tail);
    if (strips.length === 0)
      strips.push(knotCurve(kind, [{ ...end, second: start }, { ...end, second: until }]));
    const way: IAutoMovieStagedCurve = chainCurves(strips);

    const own: ICurveKnot = readKnot(way, start, "right");
    // A value or a rate that nobody stated before begins with the base.
    const held: readonly number[] = there === null ? own.value : there.value;
    const opens: boolean = start === life.start && track.rate === null;
    const speed: readonly number[] = opens ? own.rate : there === null ? own.value.map(zero) : there.rate;
    const apart: number[] = held.map((value: number, c: number): number => value - own.value[c]!);
    const faster: number[] = speed.map((rate: number, c: number): number => rate - own.rate[c]!);
    if (use.ramp === 0 && Math.hypot(...apart) > track.tolerance) return refuseJump(track, use, start, held, own.value);
    let played: IAutoMovieStagedCurve = way;
    if ([...apart, ...faster].some((value: number): boolean => value !== 0)) {
      const key: number = use.keys.find(({ second }): boolean => second > start)?.second ?? use.interval.end;
      const ends: number = use.ramp > 0 ? start + use.ramp : key;
      played = addCurves(
        way,
        knotCurve(kind, [
          { second: start, value: apart, rate: faster },
          { second: ends, value: apart.map(zero), rate: apart.map(zero) },
        ]),
      );
    }
    parts.push(cutCurve(played, start, until));
    state = readKnot(played, until, "left");
    // Behind its last key a base has come to rest or is about to. Before it, it is cut.
    going = until >= end.second ? played : goOn(kind, state, acceleration, last ?? until - start);
  }
  if (going !== null && state !== null && life.end > state.second) parts.push(cutCurve(going, state.second, life.end));
  return {
    success: true,
    value: parts.length > 0 ? foldCurve(chainCurves(parts)) : state === null ? null : Float64Array.from(state.value),
  };
}

function zero(): number {
  return 0;
}

/** Let what still moves come to rest, within the acceleration of the rig or else over `seconds`. */
function goOn(
  kind: IAutoMovieStagedCurve["kind"],
  state: ICurveKnot | null,
  acceleration: number | null,
  seconds: number,
): IAutoMovieStagedCurve | null {
  if (state === null) return null;
  const speed: number = Math.hypot(...state.rate);
  if (speed === 0) return null;
  const time: number = acceleration === null ? seconds : (2 * speed) / acceleration;
  return time > 0 ? runOut(kind, state, time) : null;
}

/** Take the side of the four numbers on which the way from what is there is the shorter one. */
function turnUse(use: IBaseUse, { value }: ICurveKnot): IBaseUse {
  const first: readonly number[] = use.keys[0]!.value;
  if (value.reduce((sum: number, part: number, c: number): number => sum + part * first[c]!, 0) >= 0) return use;
  return {
    ...use,
    keys: use.keys.map((key) => ({
      second: key.second,
      value: key.value.map((part: number): number => -part),
      rate: key.rate === null ? null : key.rate.map((part: number): number => -part),
    })),
  };
}

function refuseTwice(track: IBaseTrack, first: IBaseUse, second: IBaseUse): IAutoMovieStagingResult<never> {
  return refuseLeastWork("AutoMovieKinematicsBaseLaying.lay", {
    kind: "conflict",
    value: `${second.interval.start} s`,
    expected: "One base at a time for each coordinate, or a ramp over which the later one takes over",
    reason: `${first.name} and ${second.name} both state ${track.name} from ${second.interval.start} to ${Math.min(first.interval.end, second.interval.end)} s.`,
    fix: `End ${first.name} where ${second.name} begins, or give ${second.name} a ramp.`,
  });
}

function refuseJump(
  track: IBaseTrack,
  use: IBaseUse,
  second: number,
  before: readonly number[],
  after: readonly number[],
): IAutoMovieStagingResult<never> {
  return refuseLeastWork("AutoMovieKinematicsBaseLaying.lay", {
    kind: "conflict",
    value: after.join(", "),
    expected: `${before.join(", ")} within ${track.tolerance}, which ${track.name} has at ${second} s`,
    reason: `${use.name} begins with ${after.join(", ")} for ${track.name} at ${second} s, where it is ${before.join(", ")}. A played motion has no jump.`,
    fix: `Give ${use.name} a ramp, or begin it with the value that is there.`,
  });
}
