import type { INearestSurfacePoint } from "../mesh-nearest/INearestSurfacePoint";
import { buildRayHierarchy } from "../spatial-search/buildRayHierarchy";
import { prepareNearestSurfaceSearch } from "../surface-tree/prepareNearestSurfaceSearch";
import type { IAttributeSurface } from "./IAttributeSurface";

/**
 * Prepare the triangles of a surface for a comparison of its attributes.
 *
 * The table of triangles and the hierarchy are each built at the first question
 * that needs them and serve all later ones.
 *
 * @param positions The places of all vertices.
 * @param triangles Three of these vertices per triangle.
 */
export function prepareAttributeSurface(
  positions: ArrayLike<number>,
  triangles: ArrayLike<number>,
): IAttributeSurface {
  const vertexCount: number = positions.length / 3;
  /** The greatest vertices of the triangles that share the two lesser ones. */
  let table: Map<number, number[]> | undefined;
  let search: ReturnType<typeof prepareNearestSurfaceSearch> | undefined;

  function keyOf(a: number, b: number, c: number): readonly [number, number] {
    const low: number = Math.min(a, b, c);
    const high: number = Math.max(a, b, c);
    return [low * vertexCount + (a + b + c - low - high), high];
  }

  function indexTriangles(): Map<number, number[]> {
    const made: Map<number, number[]> = new Map();
    for (let i: number = 0; i < triangles.length; i += 3) {
      const [key, high] = keyOf(triangles[i]!, triangles[i + 1]!, triangles[i + 2]!);
      const row: number[] | undefined = made.get(key);
      if (row === undefined) made.set(key, [high]);
      else row.push(high);
    }
    return made;
  }

  return {
    triangles,
    has: (a: number, b: number, c: number): boolean => {
      const [key, high] = keyOf(a, b, c);
      return (table ??= indexTriangles()).get(key)?.includes(high) ?? false;
    },
    nearest: (point: ArrayLike<number>): INearestSurfacePoint | null =>
      (search ??= prepareNearestSurfaceSearch(buildRayHierarchy(positions, triangles)))(point),
  };
}
