import type { IAutoMovieHumanSeam } from "@automovie/interface";

export function reflect(
  jet: IAutoMovieHumanSeam.ISurfaceJet,
  axis: number = 2,
): IAutoMovieHumanSeam.ISurfaceJet {
  function mirror(v: readonly number[], sign: number): number[] {
    return v.map(
      (x: number, k: number): number => (k === axis ? -x : x) * sign,
    );
  }
  return {
    point: mirror(jet.point, 1),
    along: mirror(jet.along, -1),
    alongSecond: mirror(jet.alongSecond, 1),
    across: mirror(jet.across, 1),
    acrossSecond: mirror(jet.acrossSecond, 1),
    twist: mirror(jet.twist, -1),
  };
}
