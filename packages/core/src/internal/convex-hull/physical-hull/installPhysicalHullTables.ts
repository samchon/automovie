import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMovieVector3,
} from "@automovie/interface";

import { PHYSICAL_HULL_COORDS } from "./PHYSICAL_HULL_COORDS";
import { physicalHullEdges } from "./physicalHullEdges";
import { physicalHullFlat } from "./physicalHullFlat";

/** Install independent lazy tables without reading or copying another hull's tables. */
export function installPhysicalHullTables(
  hull: IAutoMoviePhysicalHullFaces.IHull,
): void {
  const { faces, vertices } = hull;
  const vertexCount: number = vertices.length;
  // Derive flat plane/edge tables, unique edge segments and packed GJK
  // coordinates lazily per hull instance so consumers only pay for what they read.
  Object.defineProperty(hull, "flat", {
    enumerable: true,
    configurable: true,
    get(): IAutoMoviePhysicalHullFaces.IFlat {
      const value: IAutoMoviePhysicalHullFaces.IFlat = physicalHullFlat({
        faces,
      });
      Object.defineProperty(hull, "flat", {
        value,
        enumerable: true,
        writable: true,
        configurable: true,
      });
      return value;
    },
    set(value: IAutoMoviePhysicalHullFaces.IFlat | undefined): void {
      Object.defineProperty(hull, "flat", {
        value,
        enumerable: true,
        writable: true,
        configurable: true,
      });
    },
  });
  Object.defineProperty(hull, "edges", {
    enumerable: true,
    configurable: true,
    get(): [IAutoMovieVector3, IAutoMovieVector3][] {
      const value: [IAutoMovieVector3, IAutoMovieVector3][] =
        physicalHullEdges({ faces });
      Object.defineProperty(hull, "edges", {
        value,
        enumerable: true,
        writable: true,
        configurable: true,
      });
      return value;
    },
    set(
      value: [IAutoMovieVector3, IAutoMovieVector3][] | undefined,
    ): void {
      Object.defineProperty(hull, "edges", {
        value,
        enumerable: true,
        writable: true,
        configurable: true,
      });
    },
  });
  if (vertexCount > 0) {
    Object.defineProperty(hull, PHYSICAL_HULL_COORDS, {
      configurable: true,
      get(): Float64Array | undefined {
        const coords: Float64Array = new Float64Array(vertexCount * 3);
        let safeCoords: boolean = true;
        for (let i: number = 0, o: number = 0; i < vertexCount; ++i, o += 3) {
          const v: IAutoMovieVector3 = vertices[i]!;
          coords[o] = v.x;
          coords[o + 1] = v.y;
          coords[o + 2] = v.z;
          if (
            safeCoords &&
            (Math.abs(v.x) >= 1e150 ||
              Math.abs(v.y) >= 1e150 ||
              Math.abs(v.z) >= 1e150)
          )
            safeCoords = false;
        }
        const value: Float64Array | undefined = safeCoords
          ? coords
          : undefined;
        Object.defineProperty(hull, PHYSICAL_HULL_COORDS, { value });
        return value;
      },
    });
  }
}
