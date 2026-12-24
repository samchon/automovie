import type {
  IAutoMovieModelPart,
  IAutoMovieModelProducts,
  IAutoMovieTransform,
} from "@automovie/interface";

import { placeWeldDistance } from "../mesh-topology/placeWeldDistance";
import { restExtent } from "../model-runtime/restExtent";
import { compose } from "../rigid-transforms/transform/compose";
import { identity } from "../rigid-transforms/transform/identity";

/**
 * Measure where the solids of a leaf stand after its joint has moved them.
 *
 * The clear width of a door is measured to the face of its leaf (2010 ADA Standards
 * 404.2.3). A part that another one covers across the wall, such as a handle on a
 * panel, therefore does not count.
 */
export function leafCovers(
  parts: readonly Pick<IAutoMovieModelPart, "geometry" | "transform">[], moved: IAutoMovieTransform,
): Extent[] {
  const rests: Extent[] = parts.map((part) => restExtent([part]));
  const eps: number = placeWeldDistance(
    rests.flatMap(({ min, max }) => [min, max]),
  );
  const within = (a: Extent, b: Extent): boolean => (["x", "y"] as const).every((
    axis,
  ) =>
    a.min[axis] >= b.min[axis] - eps && a.max[axis] <= b.max[axis] + eps);
  return parts.filter((_, i) => !rests.some((other) => within(rests[i]!, other) && !within(other, rests[i]!)))
    .map(({ geometry, transform }) => restExtent([{ geometry, transform: compose(moved, transform ?? identity()) }]));
}

type Extent = IAutoMovieModelProducts.IExtent;
