import type { AutoMovieVector3Tuple, IAutoMovieHumanLimbRootStrip } from "@automovie/interface";

export function edge(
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
