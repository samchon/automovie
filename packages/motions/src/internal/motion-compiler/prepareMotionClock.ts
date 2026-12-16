import { AutoMovieCoreMotionSampling } from "@automovie/core";
import type {
  AutoMovieMotionSampleSide,
  IAutoMovieConstraintError,
  IAutoMovieMotionClockSample,
  IAutoMovieMotionPreparedClock,
  IAutoMovieMotionTimePlacement,
  IAutoMovieResult,
} from "@automovie/interface";

/** Project once in parent arithmetic. Select a leg there before trusting any inverse. */
export function prepareMotionClock(
  cuts: readonly number[],
  placement: IAutoMovieMotionTimePlacement,
): IAutoMovieResult<IAutoMovieMotionPreparedClock, IAutoMovieConstraintError, null> {
  const { offset, scale }: IAutoMovieMotionTimePlacement = placement;
  const local: number[] = Array.from(cuts);
  const last: number = local.length - 1;
  const errors: IAutoMovieConstraintError[] = [];
  function issue(axis: string, value: number, cause: string, expected: string): void {
    errors.push({
      domain: "constraint", kind: "temporal", severity: "error", cause, axis,
      path: `$input.${axis}`, value, expected, reason: `The clock requires ${expected}.`,
      fix: "Supply ordered finite cuts and a positive scale with distinct projected seconds.",
    });
  }
  if (last < 1) issue("cuts", local.length, "invalid-cut", "at least two clock instants");
  for (const [i, cut] of local.entries())
    if (!Number.isFinite(cut) || (i > 0 && cut <= local[i - 1]!))
      issue(`cuts[${i}]`, cut, "invalid-cut", "strictly increasing finite local seconds");
  if (!Number.isFinite(offset)) issue("placement.offset", offset, "scale", "a finite offset");
  if (!(scale > 0) || !Number.isFinite(scale) || !Number.isFinite(1 / scale))
    issue("placement.scale", scale, "scale", "a positive finite scale with a finite inverse");
  if (errors.length !== 0) return { success: false, value: null, errors };
  const projected: readonly number[] = Object.freeze(local.map((t: number): number => offset + scale * t));
  const props: AutoMovieCoreMotionSampling.IPlaybackTime = {
    source: { start: local[0]!, end: local[last]! }, placement: { offset, scale },
    parent: { start: projected[0]!, end: projected[last]! }, loop: "none",
  };
  const prepared: ReturnType<typeof AutoMovieCoreMotionSampling.preparePlaybackSeconds> =
    AutoMovieCoreMotionSampling.preparePlaybackSeconds(props);
  if (!prepared.success) return prepared;
  for (const [i, instant] of projected.entries())
    if (!Number.isFinite(instant) || (i > 0 && instant <= projected[i - 1]!))
      issue(`cuts[${i}]`, instant, "collapsed-cut", "distinct finite film seconds");
  if (errors.length !== 0) return { success: false, value: null, errors };
  const second: (t: number) => number = prepared.value;
  let differential: AutoMovieCoreMotionSampling.IBindPlaybackSide | undefined;
  function lower(t: number): number {
    if (last === 2) return t < projected[1]! ? 0 : 1;
    let lo: number = 0;
    let hi: number = last;
    while (hi - lo > 1) {
      const mid: number = Math.floor((hi + lo) / 2);
      if (t < projected[mid]!) hi = mid;
      else lo = mid;
    }
    return lo;
  }
  function time(t: number): number {
    if (Number.isNaN(t)) throw new RangeError("A clock requires an ordered film second.");
    if (t <= projected[0]!) return local[0]!;
    if (t >= projected[last]!) return local[last]!;
    const i: number = lower(t);
    if (t === projected[i]) return local[i]!;
    return Math.max(local[i]!, Math.min(local[i + 1]!, second(t)));
  }
  function read(side: AutoMovieMotionSampleSide): (t: number) => IAutoMovieMotionClockSample {
    if (differential === undefined) {
      const full: ReturnType<typeof AutoMovieCoreMotionSampling.preparePlaybackTime> =
        AutoMovieCoreMotionSampling.preparePlaybackTime(props);
      if (!full.success) throw new Error("An admitted clock lost its derivative.");
      differential = full.value;
    }
    const query: ReturnType<typeof differential> = differential(side);
    return (t: number): IAutoMovieMotionClockSample => {
      if (Number.isNaN(t)) throw new RangeError("A clock requires an ordered film second.");
      if (t <= projected[0]! || t >= projected[last]!) return { ...query(t) };
      const i: number = lower(t);
      if (t === projected[i]) return { time: local[i]!, side, rate: 1 / scale };
      const sample: IAutoMovieMotionClockSample = query(t);
      if (sample.time <= local[i]!) return { time: local[i]!, side: "after", rate: sample.rate };
      if (sample.time >= local[i + 1]!) return { time: local[i + 1]!, side: "before", rate: sample.rate };
      return sample;
    };
  }
  return { success: true, value: { projected, time, read } };
}
