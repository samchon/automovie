import type { IAutoMoviePhysicalHullFaces } from "@automovie/interface";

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
  const { faces } = hull;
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
}
