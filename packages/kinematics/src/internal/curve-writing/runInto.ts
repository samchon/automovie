import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { curveEnd } from "../staged-motion/curveEnd";
import { cutCurve } from "./cutCurve";

/**
 * Let a curve go by one cubic from a second on until it is stopped at another one.
 *
 * Its values and its rates at both seconds stay. Of all ways between them the cubic has the least squared
 * acceleration, and nothing in it already slows down for a rest that comes behind the stop. What falls from rest
 * comes to its place so: a cubic that starts at rest and ends with twice its mean rate is the parabola of the fall.
 */
export function runInto(
  curve: IAutoMovieStagedCurve,
  from: number,
  stop: number,
): IAutoMovieStagedCurve {
  const { readStagedCurve, writeCubicPiece } = AutoMovieGeometryCubicPieceOperations;
  const { kind, width } = curve;
  const start: number = Math.max(from, curve.times[0]!);
  if (start >= stop) return cutCurve(curve, curve.times[0]!, stop);
  const [begins, leaves, ends, comes] = Array.from(
    { length: 4 },
    () => new Float64Array(width),
  ) as [Float64Array, Float64Array, Float64Array, Float64Array];
  readStagedCurve(curve, start, "right", begins, leaves);
  readStagedCurve(curve, stop, "left", ends, comes);
  const last: Float64Array = new Float64Array(4 * width);
  for (let component: number = 0; component < width; ++component)
    writeCubicPiece(last, 4 * component, stop - start, begins[component]!, leaves[component]!, ends[component]!, comes[component]!);
  // The braking cubic ends on the incoming side. A distinct hold starts
  // on the right only when the stop includes the source's final knot.
  let terminal: Float64Array | undefined;
  if (curve.terminal && stop === curveEnd(curve)) {
    terminal = curve.terminal;
    if (curve.repeats) {
      terminal = new Float64Array(width);
      readStagedCurve(curve, stop, "right", terminal);
    }
  }
  if (start === curve.times[0]!)
    return { kind, width, times: Float64Array.of(start, stop), coefficients: last, ...(terminal && { terminal }) };
  const first: IAutoMovieStagedCurve = cutCurve(curve, curve.times[0]!, start);
  const times = new Float64Array(first.times.length + 1);
  times.set(first.times);
  times[first.times.length] = stop;
  const coefficients = new Float64Array(
    first.coefficients.length + last.length,
  );
  coefficients.set(first.coefficients);
  coefficients.set(last, first.coefficients.length);
  return { kind, width, times, coefficients, ...(terminal && { terminal }) };
}
