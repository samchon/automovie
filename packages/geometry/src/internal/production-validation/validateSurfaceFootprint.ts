import {
  IAutoMovieSurface,
  IAutoMovieVector3,
  type IAutoMovieFootprintRing,
  type IAutoMovieViolationCollector,
} from "@automovie/interface";

import { AutoMovieGeometryPlanarGeometry } from "../../architecture/AutoMovieGeometryPlanarGeometry";
import { ringsTouch } from "./ringsTouch";
import { validateRing } from "./validateRing";

/**
 * Build an admitted outer ring and each hole, then require strict nesting and
 * pairwise nonoverlap.
 *
 * Each ring is built once and reused for containment/contact comparisons.
 *
 * A touching hole is refused; concave outer footprints remain supported rather
 * than convexified.
 *
 * Hole paths identify outside/touching/overlapping authored rings.
 *
 * Ring admission and every hole pair can be quadratic in ring/hole population.
 *
 * Admitted ring objects share geometric facts across all comparisons.
 *
 * Temporary ring/hole arrays release; the collector retains faults and borrowed
 * authored rings.
 */
export function validateSurfaceFootprint(
  surface: IAutoMovieSurface,
  path: string,
  collector: IAutoMovieViolationCollector,
): void {
  const outer: IAutoMovieFootprintRing | null = validateRing(
    surface.polygon,
    `${path}.polygon`,
    "surface footprint",
    collector,
  );
  const holes: (IAutoMovieFootprintRing | null)[] = (surface.holes ?? []).map(
    (hole: IAutoMovieVector3[], i: number): IAutoMovieFootprintRing | null =>
      validateRing(hole, `${path}.holes[${i}]`, "footprint hole", collector),
  );
  if (outer === null) return;
  holes.forEach((hole: IAutoMovieFootprintRing | null, i: number): void => {
    if (hole === null) return;
    const hp: string = `${path}.holes[${i}]`;
    if (!AutoMovieGeometryPlanarGeometry.polygonInside(hole.plan, outer.plan))
      collector.push(
        "type",
        hp,
        "footprint hole must lie inside the surface footprint, but it reaches outside it",
        surface.holes![i],
      );
    else if (ringsTouch(hole, outer))
      collector.push(
        "type",
        hp,
        "footprint hole must lie strictly inside the surface footprint, but it touches the outer ring; author the notch in the outer ring instead",
        surface.holes![i],
      );
    for (let other: number = 0; other < i; ++other) {
      const before: IAutoMovieFootprintRing | null = holes[other]!;
      if (
        before !== null && AutoMovieGeometryPlanarGeometry.polygonsOverlap(hole.plan, before.plan)
      )
        collector.push(
          "type",
          hp,
          `footprint hole must stay clear of hole [${other}], but the two share plan area`,
          surface.holes![i],
        );
    }
  });
}
