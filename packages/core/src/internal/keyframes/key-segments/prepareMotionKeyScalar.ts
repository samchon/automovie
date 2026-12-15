import type {
  AutoMovieCoreMotionKeyCurve as Curve,
} from "../../../motion/interpolation/AutoMovieCoreMotionKeyCurve";
import type {
  IAutoMovieCoreMotionKeyChannelScalar as Scalar,
} from "../../../motion/interpolation/IAutoMovieCoreMotionKeyChannelScalar";
import { shortestDegrees } from "../../scalar-arithmetic/scalarArithmetic/shortestDegrees";
import {
  motionKeyWithin,
  type IMotionKeyHull,
} from "../prepareMotionKeyBounds";
import {
  bindMotionKeyMeasure,
  type IMotionKeyClock,
  type IMotionKeyMeasure,
} from "../prepareMotionKeyClock";
import type { ICompiledMotionKeyChannel } from "./ICompiledMotionKeyChannel";
import type { IMotionKeySourcePaths } from "./IMotionKeySourcePaths";
import type { ISpan } from "./ISpan";
import type { Refusal } from "./Refusal";
import { bindLanes } from "./bindLanes";
import { compile } from "./compile";
import { domain } from "./domain";
import { readPeaks } from "./readPeaks";

/** Prepare scalar playback and its independent range and speed proofs. */
export function prepareMotionKeyScalar(
  clock: IMotionKeyClock,
  channel: Scalar,
  paths: IMotionKeySourcePaths,
  estimatePeak: boolean = true,
): ICompiledMotionKeyChannel<number, number, Curve.IPrepared> | Refusal {
  const values: number[] = [...channel.values];
  if (channel.angle === true)
    for (const [k, value] of channel.values.entries()) {
      // Exact angle arithmetic reads only finite values.
      if (Math.abs(value) === Infinity) return domain(paths.value(k), value);
      if (k === 0) continue;
      // Use the ordinary difference where it preserves the angular remainder.
      const diff: number = value - channel.values[k - 1]!;
      const difference: number =
        Math.abs(diff) <= 360
          ? diff
          : (value % 360) - (channel.values[k - 1]! % 360);
      values[k] =
        values[k - 1]! + shortestDegrees(difference);
    }
  const result = compile(
    clock,
    [{ values, interpolation: channel.interpolation }],
    paths,
    estimatePeak,
  );
  if (!result.success) return result;
  const { lanes, spans } = result;
  const measure: IMotionKeyMeasure<number, number> = bindLanes(
    lanes,
    spans,
    (read: (axis: number) => number): number => read(0),
  );
  const segments: readonly Curve.IScalarSegment[] = Object.freeze(
    spans.map((span: ISpan, i: number): Curve.IScalarSegment =>
      Object.freeze({
        start: clock.times[i]!,
        end: clock.times[i + 1]!,
        range: span.hulls[0]!.range,
        speedBound: span.speedBound,
      }),
    ),
  );
  const hulls: IMotionKeyHull[] = spans.map(
    (span: ISpan): IMotionKeyHull => span.hulls[0]!,
  );
  return {
    ...measure,
    prepared: Object.freeze({
      type: "scalar",
      times: clock.times,
      segments,
      peak: readPeaks(spans),
      within: (range: Curve.IRange): Curve.IWithin =>
        motionKeyWithin(values, hulls, range),
      ...bindMotionKeyMeasure(clock, measure),
    }),
  };
}
