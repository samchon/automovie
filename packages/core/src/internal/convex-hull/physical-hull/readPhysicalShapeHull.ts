import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePhysicalShapeHull,
} from "@automovie/interface";

import { buildPhysicalHullFaces } from "./buildPhysicalHullFaces";

/** Read the hull carried by the shape or build its point hull. */
export function readPhysicalShapeHull(
  shape: IAutoMoviePhysicalShapeHull,
): IAutoMoviePhysicalHullFaces.IHull {
  return shape.hull ?? buildPhysicalHullFaces(shape.points);
}
