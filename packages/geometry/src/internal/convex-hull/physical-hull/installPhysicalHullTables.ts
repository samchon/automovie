import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMovieVector3,
} from "@automovie/interface";

import { PHYSICAL_HULL_COORDS } from "./PHYSICAL_HULL_COORDS";
import { physicalHullEdges } from "./physicalHullEdges";
import { physicalHullFlat } from "./physicalHullFlat";

/**
 * Install independent lazy tables without reading or copying another hull's tables.
 *
 * Each table is computed for its first reader and lies beside the hull, not in it, so
 * a frozen hull has them too.
 */
export function installPhysicalHullTables(
  hull: IAutoMoviePhysicalHullFaces.IHull,
): void {
  const { faces, vertices } = hull;
  let flat: IAutoMoviePhysicalHullFaces.IFlat | undefined;
  let edges: IAutoMoviePhysicalHullFaces.IHull["edges"];
  Object.defineProperty(hull, "flat", {
    enumerable: true,
    configurable: true,
    get: (): IAutoMoviePhysicalHullFaces.IFlat =>
      (flat ??= physicalHullFlat({ faces })),
  });
  Object.defineProperty(hull, "edges", {
    enumerable: true,
    configurable: true,
    get: (): IAutoMoviePhysicalHullFaces.IHull["edges"] =>
      (edges ??= physicalHullEdges({ faces })),
  });
  if (vertices.length === 0) return;
  let coords: Float64Array | null | undefined;
  Object.defineProperty(hull, PHYSICAL_HULL_COORDS, {
    configurable: true,
    get(): Float64Array | undefined {
      if (coords === undefined) coords = packed(vertices);
      return coords ?? undefined;
    },
  });
}

/** The corners as one row of numbers, or `null` where one is so far out that its square overflows. */
function packed(vertices: readonly IAutoMovieVector3[]): Float64Array | null {
  const coords: Float64Array = new Float64Array(vertices.length * 3);
  for (let i: number = 0, o: number = 0; i < vertices.length; ++i, o += 3) {
    const { x, y, z }: IAutoMovieVector3 = vertices[i]!;
    if (Math.abs(x) >= 1e150 || Math.abs(y) >= 1e150 || Math.abs(z) >= 1e150)
      return null;
    coords[o] = x;
    coords[o + 1] = y;
    coords[o + 2] = z;
  }
  return coords;
}
