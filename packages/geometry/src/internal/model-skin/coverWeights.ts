import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMovieVector3,
} from "@automovie/interface";

import * as V from "../vectors/vector3";
import type { IBoneHeat } from "./IBoneHeat";
import { boneHeat } from "./boneHeat";

/**
 * How far each vertex of a convex cover follows each bone, by {@link boneHeat}.
 *
 * @param hull The convex cover.
 * @param triangles Its faces as triples of `hull.vertices`.
 * @param bars Both ends of each bone.
 * @returns For each bone, the weight at each vertex. They add up to one.
 */
export function coverWeights(
  hull: IAutoMoviePhysicalHullFaces.IHull,
  triangles: readonly number[],
  bars: readonly [IAutoMovieVector3, IAutoMovieVector3][],
): readonly Float64Array[] {
  const { vertices, faces, tolerance } = hull;
  const { weights, blind }: IBoneHeat = boneHeat({
    vertices,
    triangles,
    bones: bars.map((bar) => [bar]),
    tolerance,
    // The body is convex, so the way runs inside it if both ends lie in it.
    sees: (_, point) => !faces.some(({ normal, offset }) =>
      V.dot(normal, point) > offset + tolerance,
    ),
  });
  if (blind.length)
    throw new RangeError("No bone of the cover is visible from its surface");
  return weights;
}
