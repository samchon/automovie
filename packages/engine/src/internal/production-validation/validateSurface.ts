import {
  IAutoMovieSurface,
  type IAutoMovieViolationCollector,
} from "@automovie/interface";

import { AutoMovieEngineValidation } from "../../validation/AutoMovieEngineValidation";
import { validateSurfaceFootprint } from "./validateSurfaceFootprint";
import { validateSurfaceGround } from "./validateSurfaceGround";

/**
 * Delegate footprint and ground admission, then check color and availability.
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
  validateSurfaceGround(surface, path, collector);
  if (surface.color !== undefined) {
    AutoMovieEngineValidation.validateColor(
      surface.color,
      `${path}.color`,
      collector,
    );
    const alpha: number | null = surface.color.a;
    if (alpha !== null && alpha !== 1)
      collector.push(
        "range",
        `${path}.color.a`,
        "a visible ground patch must be opaque",
        alpha,
      );
  }
  if (surface.availableStart !== undefined && surface.availableStart < 0)
    collector.push(
      "range",
      `${path}.availableFrom`,
      "a scoped surface availability start must be nonnegative",
      surface.availableStart,
    );
}
