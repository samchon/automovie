import type {
  IAutoMovieConstructionLoft,
  IAutoMovieModelDrawing,
} from "@automovie/interface";

import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";

/**
 * Verify that a visual boundary's support loft matches the drawing form of its owning part.
 *
 * For a leaf occurrence, requires `boundary.feature === "drawing"` and an identical
 * `IAutoMovieConstructionLoft` (`axis`, `loops`, stations, knots, marks, holes and guides).
 * For an imported occurrence, rejects unmapped triangle-only sources without feature provenance.
 */
export function loftMatchesBoundary(
  boundary: IAutoMovieGeometryPartCompiled.IBoundary,
): { readonly ok: true; readonly loft: IAutoMovieConstructionLoft } | { readonly ok: false; readonly reason: string } {
  if (boundary.unmappedImport) {
    return {
      ok: false,
      reason: `Imported boundary "${boundary.boundary.feature}" has no mapped source feature correspondence.`,
    };
  }
  const profile: IAutoMovieConstructionLoft = boundary.boundary.profile;
  const drawing: IAutoMovieModelDrawing["form"] | null = boundary.drawingForm;
  if (drawing === null) {
    return {
      ok: false,
      reason: `Boundary "${boundary.boundary.feature}" requires a High replacement drawing form.`,
    };
  }
  if (drawing.type !== "loft") {
    return {
      ok: false,
      reason: `Boundary "${boundary.boundary.feature}" requires a loft drawing form, received "${drawing.type}".`,
    };
  }
  if (boundary.boundary.feature === "drawing") {
    if (!loftsEqual(profile, drawing)) {
      return {
        ok: false,
        reason: `Boundary profile does not match the leaf's bound drawing loft.`,
      };
    }
  }
  const hasLoop: boolean = profile.loops.some(
    (loop) => loop.name === boundary.boundary.loop,
  );
  if (!hasLoop) {
    return {
      ok: false,
      reason: `Boundary references missing loop "${boundary.boundary.loop}" on loft "${profile.name}".`,
    };
  }
  return { ok: true, loft: profile };
}

function loftsEqual(
  a: IAutoMovieConstructionLoft,
  b: IAutoMovieConstructionLoft,
): boolean {
  if (a === b) return true;
  return JSON.stringify(a) === JSON.stringify(b);
}
