import type { IAutoMovieStagedCurve } from "@automovie/interface";

/**
 * Drop the pieces of a curve that begin at a second or behind it.
 *
 * The piece in which the second lies stays whole, so no number of the curve changes and it
 * may last longer than what it is written for. A curve that comes again stays as it is.
 */
export function endCurve(
  curve: IAutoMovieStagedCurve,
  end: number,
): IAutoMovieStagedCurve {
  const { kind, width, times, coefficients, repeats } = curve;
  const pieces: number = times.length - 1;
  if (repeats || pieces === 1 || times[pieces - 1]! < end) return curve;
  let kept: number = 1;
  while (times[kept]! < end) ++kept;
  return {
    kind,
    width,
    times: times.slice(0, kept + 1),
    coefficients: coefficients.slice(0, 4 * width * kept),
  };
}
