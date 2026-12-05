import { AutoMovieEngineStationHermite } from "@automovie/engine";
import type { IAutoMovieHumanTrunkSolve } from "@automovie/interface";

/**
 * The quintic Hermite of a function between two ends that carry their
 * values, slopes and curvatures: the one-variable rule every outline piece
 * of the shoulders is built with, C2 at both ends by construction.
 *
 * @param a The jet at `y0`.
 * @param b The jet at `y1`.
 * @param y0 Start of the interval.
 * @param y1 End of the interval.
 * @param y Position in the interval.
 * @returns The function's jet at `y`.
 */
export function humanTrunkSolveQuintic(
  a: IAutoMovieHumanTrunkSolve.IJet,
  b: IAutoMovieHumanTrunkSolve.IJet,
  y0: number,
  y1: number,
  y: number,
): IAutoMovieHumanTrunkSolve.IJet {
  const H: number = y1 - y0;
  const u: number = (y - y0) / H;
  const ends: number[] = [
    a.value,
    a.slope,
    a.curvature,
    b.curvature,
    b.slope,
    b.value,
  ];
  function read(order: 0 | 1 | 2): number {
    const w: number[] = AutoMovieEngineStationHermite.weights(
      u,
      H,
      order,
      true,
    );

    return w.reduce(
      (s: number, weight: number, k: number): number => s + weight * ends[k]!,
      0,
    );
  }

  return { value: read(0), slope: read(1), curvature: read(2) };
}
