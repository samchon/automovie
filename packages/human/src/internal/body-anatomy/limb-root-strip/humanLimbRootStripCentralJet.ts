import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanLimbRootStrip,
} from "@automovie/interface";

/** Central-difference jet at `p` from its neighbours `a` and `b`, `step` apart. */
export function humanLimbRootStripCentralJet(
  p: AutoMovieVector3Tuple,
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
  step: number,
): IAutoMovieHumanLimbRootStrip.IJet {
  return {
    point: p,
    first: [0, 1, 2].map(
      (k: number): number => (b[k]! - a[k]!) / (2 * step),
    ) as AutoMovieVector3Tuple,
    second: [0, 1, 2].map(
      (k: number): number => (b[k]! - 2 * p[k]! + a[k]!) / (step * step),
    ) as AutoMovieVector3Tuple,
  };
}
