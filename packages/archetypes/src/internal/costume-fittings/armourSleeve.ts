import type { IAutoMovieModelShape } from "@automovie/interface";

import { deriveArmourSize } from "./deriveArmourSize";

/**
 * A limb guard's wall: an oval tube of sixteen facets from the part's origin up.
 *
 * @param across Outer half breadth along X, metres.
 * @param along Outer half depth along Z, metres.
 * @param fitted Whether the facets' middles, not their corners, lie on these
 *   sizes, so that the round limb inside touches every facet.
 */
export function armourSleeve(
  height: number,
  across: number,
  along: number,
  wall: number,
  fitted: boolean,
): IAutoMovieModelShape {
  const inner = (outer: number): number =>
    deriveArmourSize(
      [
        { factor: 1, powers: { outer: 1 } },
        { factor: -1, powers: { wall: 1 } },
      ],
      { outer, wall },
    );
  const breadth: number = inner(across);
  if (fitted)
    return {
      type: "tube",
      segments: 16,
      radii: "face",
      stations: [0, height].map((y) => ({ y, outer: across, inner: breadth })),
    };
  const radius = { x: breadth, z: inner(along) };
  return {
    type: "loft",
    closed: true,
    outer: [0, height].map((y) => ({
      y,
      radius: { x: across, z: along },
      segments: 16,
    })),
    inner: [0, height].map((y) => ({ y, radius, segments: 16 })),
  };
}
