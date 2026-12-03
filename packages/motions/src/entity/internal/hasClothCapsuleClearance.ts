import { AutoMovieEngineMath } from "@automovie/engine";

import type { IClothCapsuleBounds } from "./IClothCapsuleBounds";

/** Prove strict separation of the swept props and adjacent cloth states. */
export function hasClothCapsuleClearance(
  from: IClothCapsuleBounds,
  to: IClothCapsuleBounds,
): boolean {
  // The fixed end spheres or the rotation-enclosing sphere translate along a
  // straight line. Their extrema lie in the union bounds of the two keys.
  // Each cloth face lies in the bounds of its particles, including the pins.
  // Widen the single rounded sphere extremum outward before testing the gap.
  let separated: boolean = false;
  for (const axis of ["x", "y", "z"] as const) {
    const low: number = Math.min(from.capsule.min[axis], to.capsule.min[axis]);
    const high: number = Math.max(from.capsule.max[axis], to.capsule.max[axis]);
    const clothLow: number = Math.min(from.cloth.min[axis], to.cloth.min[axis]);
    const clothHigh: number = Math.max(
      from.cloth.max[axis],
      to.cloth.max[axis],
    );
    if (
      !(
        Math.max(Math.abs(low), Math.abs(high), Math.abs(clothLow), Math.abs(clothHigh)) <
        Number.MAX_VALUE
      )
    )
      return false;
    separated ||=
      AutoMovieEngineMath.adjacentFloat64(high, true) < clothLow ||
      clothHigh < AutoMovieEngineMath.adjacentFloat64(low, false);
  }
  return separated;
}
