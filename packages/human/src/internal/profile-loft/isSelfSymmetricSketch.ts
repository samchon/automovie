import type { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";

import { humanSketchReflection } from "./humanSketchReflection";

/**
 * Certify that an unpaired sketch is its own reflection across x = 0, including
 * its points, sharp `corners`, and axial `turns`.
 *
 * Accepts both (a) ring-symmetric lofts (start/end on x = 0 with a consistent involutive
 * point reflection across every ring, preserving `corners` and `turns`) and (b) row-mirrored
 * sweeps (such as lips/lipSlit where `start = reflect(end)`, `rows[r] = reflect(rows[n - 1 - r])`,
 * and `turns` match across mirrored rows).
 */
export function isSelfSymmetricSketch(sketch: AutoMovieGeometryLoftAssembly.ISketch): boolean {
  return humanSketchReflection(sketch) !== undefined;
}
