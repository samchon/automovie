import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanLimbRootStrip,
} from "@automovie/interface";

/**
 * The jet of a smooth curve at its end, read by one-sided differences of
 * third order into it, since nothing exists past the end.
 *
 * @param at The curve's point at a run, mm.
 * @param run Where the jet is read, mm: the curve's end.
 * @param step Step of the differences, mm, signed into the curve.
 * @returns The point and its first and second derivatives per mm.
 */
export function humanLimbRootStripEdge(
  at: IAutoMovieHumanLimbRootStrip.EdgeAt,
  run: number,
  step: number,
): IAutoMovieHumanLimbRootStrip.IJet {
  const p: AutoMovieVector3Tuple = at(run);
  const a: AutoMovieVector3Tuple = at(run + step);
  const b: AutoMovieVector3Tuple = at(run + 2 * step);
  const c: AutoMovieVector3Tuple = at(run + 3 * step);

  return {
    point: p,
    first: [0, 1, 2].map(
      (k: number): number =>
        (-11 * p[k]! + 18 * a[k]! - 9 * b[k]! + 2 * c[k]!) / (6 * step),
    ) as AutoMovieVector3Tuple,
    second: [0, 1, 2].map(
      (k: number): number =>
        (2 * p[k]! - 5 * a[k]! + 4 * b[k]! - c[k]!) / (step * step),
    ) as AutoMovieVector3Tuple,
  };
}
