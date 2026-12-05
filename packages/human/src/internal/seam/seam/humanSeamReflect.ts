import type { IAutoMovieHumanSeam } from "@automovie/interface";

/**
 * A surface jet mirrored across a coordinate plane (J6): every vector's
 * `axis` component changes sign, and `along` and `twist` change sign as
 * well, because the mirrored piece runs its along parameter backward to
 * keep its outward orientation.
 *
 * @param jet Jet of the canonical side.
 * @param axis Mirrored coordinate, 2 for the body's lateral `z`.
 */
export function humanSeamReflect(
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
