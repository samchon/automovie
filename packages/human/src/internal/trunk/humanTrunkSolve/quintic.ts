import { AutoMovieEngineStationHermite } from "@automovie/engine";
import type { IAutoMovieHumanTrunkSolve } from "@automovie/interface";

export function quintic(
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
