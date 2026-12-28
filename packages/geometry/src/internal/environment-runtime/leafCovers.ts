import type {
  IAutoMovieModelPart,
  IAutoMovieModelProducts,
} from "@automovie/interface";

import { placeWeldDistance } from "../mesh-topology/placeWeldDistance";

/**
 * Name the solids of a leaf that count for the way beside it.
 *
 * The clear width of a door is measured to the face of its leaf (2010 ADA Standards
 * 404.2.3). A part that another one covers across the wall, such as a handle on a
 * panel, therefore does not count.
 *
 * @param boxOf The box of a part at rest.
 */
export function leafCovers(
  parts: readonly IAutoMovieModelPart[],
  boxOf: (part: IAutoMovieModelPart) => IAutoMovieModelProducts.IExtent,
): readonly IAutoMovieModelPart[] {
  type Extent = IAutoMovieModelProducts.IExtent;
  const rests: Extent[] = parts.map(boxOf);
  const eps: number = placeWeldDistance(
    rests.flatMap(({ min, max }) => [min, max]),
  );
  const within = (a: Extent, b: Extent): boolean => (["x", "y"] as const).every((
    axis,
  ) =>
    a.min[axis] >= b.min[axis] - eps && a.max[axis] <= b.max[axis] + eps);
  return parts.filter((_, i) => !rests.some((other) => within(rests[i]!, other) && !within(other, rests[i]!)));
}
