import {
  IAutoMovieSurface,
  type IAutoMovieViolationCollector,
} from "@automovie/interface";

import { validateColor } from "../validation-diagnostics/validateColor";
import { validateSurfaceFootprint } from "./validateSurfaceFootprint";
import { validateSurfaceHeightRule } from "./validateSurfaceHeightRule";

/**
 * Delegate footprint and ground admission, then check color, limits and availability.
 *
 * Footprint and height responsibilities are separated by the existing surface
 * schema.
 *
 * Caller-relative footprint/ground paths remain stable.
 *
 * Polygon/lattice sizes drive delegated costs.
 *
 * Surface helpers share the same collector and canonical polygon/height owners.
 *
 * Only caller-owned diagnostics remain; no terrain mesh is retained.
 */
export function validateSurface(
  surface: IAutoMovieSurface,
  path: string,
  collector: IAutoMovieViolationCollector,
): void {
  validateSurfaceFootprint(surface, path, collector);
  validateSurfaceHeightRule(surface.height, `${path}.height`, collector);
  if (surface.color !== undefined) {
    validateColor(surface.color, `${path}.color`, collector);
    const alpha: number | null = surface.color.a;
    if (alpha !== null && alpha !== 1)
      collector.push(
        "range",
        `${path}.color.a`,
        "a visible ground patch must be opaque",
        alpha,
      );
  }
  for (const limit of ["load", "pressure"] as const) {
    const value: number | undefined = surface[limit];
    if (value !== undefined && value <= 0)
      collector.push(
        "range",
        `${path}.${limit}`,
        "what a surface bears must be positive",
        value,
      );
  }
  if (surface.availableStart !== undefined && surface.availableStart < 0)
    collector.push(
      "range",
      `${path}.availableStart`,
      "a scoped surface availability start must be nonnegative",
      surface.availableStart,
    );
}
