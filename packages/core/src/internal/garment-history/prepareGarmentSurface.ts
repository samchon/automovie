import type {
  IAutoMovieGarmentTopology,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieSoftBodySurface,
  IAutoMovieSoftBodySurfaceGeometry,
  IAutoMovieVector2,
} from "@automovie/interface";

import type { AutoMovieCoreGarmentSurface } from "../../garment/AutoMovieCoreGarmentSurface";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { prepareSoftBodySurfaceGeometry } from "../soft-body-surface/prepareSoftBodySurfaceGeometry";

/** Derive the physical normals before splitting vertices along UV seams. */
export function prepareGarmentSurface(
  subject: string,
  topology: IAutoMovieGarmentTopology,
): IAutoMovieResult<AutoMovieCoreGarmentSurface.Read, IAutoMovieGeometryError, null> {
  const { masses, flat, panels, particles, indices } = topology;
  if (!subject.trim() || !masses.length || !indices.length || indices.length % 3 ||
      particles.length !== flat.length || panels.length !== flat.length ||
      particles.some((p: number): boolean => !Number.isInteger(p) || p < 0 || p >= masses.length) ||
      indices.some((i: number): boolean => !Number.isInteger(i) || i < 0 || i >= particles.length) ||
      flat.some((p: IAutoMovieVector2): boolean => !Number.isFinite(Math.fround(p.x)) || !Number.isFinite(Math.fround(p.y))))
    return refuseGeometry("mesh", "Invalid garment subject, particle map, triangles or material coordinates.", { path: "topology" });
  for (let i: number = 0; i < indices.length; i += 3) {
    const a: number = particles[indices[i]!]!;
    const b: number = particles[indices[i + 1]!]!;
    const c: number = particles[indices[i + 2]!]!;
    if (a === b || b === c || a === c)
      return refuseGeometry("mesh", "A seam collapsed a triangle.", { path: "indices[" + i + "]" });
  }
  const physical: (
    state: IAutoMovieSoftBodySurfaceGeometry.IProps["state"],
  ) => IAutoMovieSoftBodySurface =
    prepareSoftBodySurfaceGeometry({ ...topology, id: subject });
  return {
    success: true,
    value: (positions: number[], step: number): IAutoMovieSoftBodySurface =>
      physical({ positions, step }),
  };
}
