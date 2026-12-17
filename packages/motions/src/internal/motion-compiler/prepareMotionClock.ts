import {
  AutoMovieCoreKeyframeSearch,
  AutoMovieCoreMotionSampling,
} from "@automovie/core";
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
  function issue(
    axis: string,
    value: number,
    cause: string,
    expected: string,
  ): void {
    errors.push({
      domain: "constraint",
      kind: "temporal",
      severity: "error",
      cause,
      axis,
      path: `$input.${axis}`,
      value,
      expected,
      reason: `The clock requires ${expected}.`,
      fix: "Supply ordered finite cuts and a positive scale with distinct projected seconds.",
    });
  }
  if (last < 1)
    issue("cuts", local.length, "invalid-cut", "at least two clock instants");
  for (let i: number = 0; i <= last; ++i) {
    const cut: number = local[i]!;
    if (!Number.isFinite(cut) || (i > 0 && cut <= local[i - 1]!))
      issue(`cuts[${i}]`, cut, "invalid-cut", "strictly increasing finite local seconds");
  }
  if (!Number.isFinite(offset))
    issue("placement.offset", offset, "scale", "a finite offset");
  const rate: number = 1 / scale;
  if (!(scale > 0) || !Number.isFinite(scale) || !Number.isFinite(rate))
    issue("placement.scale", scale, "scale", "a positive finite scale with a finite inverse");
  if (errors.length !== 0) return { success: false, value: null, errors };
  const start: number = offset + scale * local[0]!;
  const end: number = offset + scale * local[last]!;
  const props: AutoMovieCoreMotionSampling.IPlaybackTime = {
    source: { start: local[0]!, end: local[last]! },
    placement: { offset, scale },
    parent: { start, end },
    loop: "none",
  };
  const prepared: ReturnType<typeof AutoMovieCoreMotionSampling.preparePlaybackSeconds> =
    AutoMovieCoreMotionSampling.preparePlaybackSeconds(props);
  if (!prepared.success) return prepared;
  const projected: number[] = new Array<number>(local.length);
  for (let i: number = 0; i <= last; ++i) {
    const instant: number = i === 0
      ? start
      : i === last
        ? end
        : offset + scale * local[i]!;
    projected[i] = instant;
    if (!Number.isFinite(instant) || (i > 0 && instant <= projected[i - 1]!))
      issue(`cuts[${i}]`, instant, "collapsed-cut", "distinct finite film seconds");
  }
  if (errors.length !== 0) return { success: false, value: null, errors };
  Object.freeze(projected);
  const second: (t: number) => number = prepared.value;
  const pivot: number = projected[1]!;
  const source: number = local[1]!;
  const lower: (t: number) => number = last <= 2
    ? (t: number): number => t < pivot ? 0 : 1
    : AutoMovieCoreKeyframeSearch.prepareSegmentSweep(
        local.length,
        (i: number): number => projected[i]!,
        "next",
      );
  let differential: AutoMovieCoreMotionSampling.IBindPlaybackSide | undefined;
  function time(t: number): number {
    if (Number.isNaN(t))
      throw new RangeError("A clock requires an ordered film second.");
    // Core already pins both outer limits. With one interior cut only
    // that cut can bound the inverse more tightly, on its incoming or outgoing side.
    if (last === 1) return second(t);
    if (last === 2) {
      if (t === pivot) return source;
      return t < pivot
        ? Math.min(source, second(t))
        : Math.max(source, second(t));
    }
    if (t <= start) return local[0]!;
    if (t >= end) return local[last]!;
    const i: number = lower(t);
    if (t === projected[i]) return local[i]!;
    return Math.max(local[i]!, Math.min(local[i + 1]!, second(t)));
  }
  function read(
    side: AutoMovieMotionSampleSide,
  ): (
    t: number,
  ) => IAutoMovieMotionClockSample {
    if (differential === undefined) {
      const full: ReturnType<typeof AutoMovieCoreMotionSampling.preparePlaybackTime> =
        AutoMovieCoreMotionSampling.preparePlaybackTime(props);
      if (!full.success)
        throw new Error("An admitted clock lost its derivative.");
      differential = full.value;
    }
    const query: ReturnType<typeof differential> = differential(side);
    return (t: number): IAutoMovieMotionClockSample => {
      if (Number.isNaN(t))
        throw new RangeError("A clock requires an ordered film second.");
      if (t <= start || t >= end) return { ...query(t) };
      const i: number = lower(t);
      if (t === projected[i]) return { time: local[i]!, side, rate };
      const sample: IAutoMovieMotionClockSample = query(t);
      if (sample.time <= local[i]!)
        return { time: local[i]!, side: "after", rate: sample.rate };
      if (sample.time >= local[i +
        1]!)
        return { time: local[i + 1]!, side: "before", rate: sample.rate };
      return sample;
    };
  }
  return { success: true, value: { projected, time, read } };
}
