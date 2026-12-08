import type { IAutoMoviePlanarPoint } from "@automovie/interface";

/*
 * The corner at ring position `index` with its two ring neighbours.
 */
export function cornerTriangle(
  polygon: readonly IAutoMoviePlanarPoint[],
  ring: readonly number[],
  index: number,
): [IAutoMoviePlanarPoint, IAutoMoviePlanarPoint, IAutoMoviePlanarPoint] {
  return [
    polygon[ring[(index + ring.length - 1) % ring.length]!]!,
    polygon[ring[index]!]!,
    polygon[ring[(index + 1) % ring.length]!]!,
  ];
}
