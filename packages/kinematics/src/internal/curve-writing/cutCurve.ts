import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { unrollCurve } from "../staged-motion/unrollCurve";
import { standCurve } from "./standCurve";

/**
 * Take the part of a curve between two seconds inside it. No value changes.
 *
 * A piece that is cut keeps its cubic, and the one that begins at the cut has it written
 * from there. A curve that repeats is unrolled over the cut first, and a cut outside the
 * curve's times holds the nearer end value over the asked interval. An infinite second cuts
 * nothing on its side.
 */
export function cutCurve(
  written: IAutoMovieStagedCurve,
  start: number,
  end: number,
): IAutoMovieStagedCurve {
  const curve: IAutoMovieStagedCurve =
    written.repeats === undefined
      ? written
      : unrollCurve(written, {
          start: Math.min(start, end),
          end: Math.max(start, end),
        });
  const { times, width } = curve;
  const last: number = times.length - 1;
  if (start <= times[0]! && times[last]! <= end) return curve;
  const from: number = Math.max(start, times[0]!);
  const to: number = Math.min(end, times[last]!);
  if (from >= to) {
    const value: Float64Array = new Float64Array(width);
    const before: boolean = start < end && end <= times[0]!;
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(
      curve,
      before ? end : start,
      before ? "left" : "right",
      value,
    );
    const [earlier, later]: readonly [number, number] = [
      Math.min(start, end),
      Math.max(start, end),
    ];
    return standCurve(curve.kind, value, {
      start: earlier > -Infinity ? earlier : later - 1,
      end: later < Infinity ? later : earlier,
    });
  }
  const first: number = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(
    times,
    from,
    "right",
  ).piece;
  const final: number = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(
    times,
    to,
    "left",
  ).piece;
  const coefficients: Float64Array = curve.coefficients.slice(
    4 * width * first,
    4 * width * (final + 1),
  );
  if (from !== times[first])
    for (let component: number = 0; component < width; ++component)
      AutoMovieGeometryCubicPieceOperations.restartCubicPiece(
        coefficients,
        4 * component,
        coefficients,
        4 * component,
        from - times[first]!,
      );
  const innerCount: number = Math.max(0, final - first);
  const outTimes: Float64Array = new Float64Array(innerCount + 2);
  outTimes[0] = from;
  if (innerCount > 0) outTimes.set(times.subarray(first + 1, final + 1), 1);
  outTimes[innerCount + 1] = to;
  return {
    kind: curve.kind,
    width,
    times: outTimes,
    coefficients,
    ...(to === times[last] && curve.terminal && { terminal: curve.terminal }),
  };
}
