import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePhysicalShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../../binary64/binary64Operations";
import { readPhysicalShapeHull } from "../../convex-hull/physical-hull/readPhysicalShapeHull";
import { prepareHullSupport } from "../support/prepareHullSupport";
import { CONVEX_CORE_REACH } from "./CONVEX_CORE_REACH";
import type { IConvexCore } from "./IConvexCore";

/** Lay out a shape's convex core for the searches that read its support vertices. */
export function prepareConvexCore(shape: IAutoMoviePhysicalShape): IConvexCore {
  if (shape.kind === "sphere") return { kind: "sphere", gjkReady: true };
  if (shape.kind === "capsule")
    return {
      kind: "capsule",
      halfLength: shape.halfLength,
      gjkReady: Math.abs(shape.halfLength) < CONVEX_CORE_REACH,
    };
  if (shape.kind === "box") {
    const { x: hx, y: hy, z: hz }: IAutoMovieVector3 = shape.halfExtents;
    return {
      kind: "box",
      hx,
      hy,
      hz,
      gjkReady:
        Math.max(hx, hy, hz) < CONVEX_CORE_REACH &&
        hypotBinary64(hx, hy, hz) > 1 / CONVEX_CORE_REACH,
    };
  }
  const hull: IAutoMoviePhysicalHullFaces.IHull = readPhysicalShapeHull(shape);
  const count: number = hull.vertices.length;
  const coords: Float64Array = new Float64Array(count * 3);
  hull.vertices.forEach(({ x, y, z }: IAutoMovieVector3, i: number): void => {
    coords[3 * i] = x;
    coords[3 * i + 1] = y;
    coords[3 * i + 2] = z;
  });
  return {
    kind: "hull",
    coords,
    support: prepareHullSupport(hull.vertices),
    count,
    gjkReady:
      hull.faces.length > 0 &&
      count > 0 &&
      coords.every((value: number): boolean => Math.abs(value) < CONVEX_CORE_REACH),
  };
}
