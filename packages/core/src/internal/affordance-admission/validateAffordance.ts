import type {
  IAutoMovieAffordance,
  IAutoMovieVector3,
  IAutoMovieViolationAppendRotationSink,
} from "@automovie/interface";

import { prepareConvexHull2D } from "../convex-hull/hullQueries/prepareConvexHull2D";
import { validateTransformScalars } from "../model-validation/validateTransformScalars";
import { DIMENSIONS } from "./DIMENSIONS";
import { validateOutline } from "./validateOutline";

/**
 * Admit a frame, require every optional dimension present to be positive,
 * admit a surface's drawable outline, then require stack-top extent plan
 * points to span area or point-like kinds to have null extent.
 *
 * An `outline` belongs to a `surface` with a `width` and `depth`; it has at
 * least three finite XZ points, each inside the width by depth rectangle
 * centred on the frame within a nanometre, encloses positive area and is
 * simple, no two of its non-adjacent edges meeting, because the render clips
 * the surface's graphics to it.
 */
export function validateAffordance(
  affordance: IAutoMovieAffordance,
  path: string,
  collector: IAutoMovieViolationAppendRotationSink,
): void {
  validateTransformScalars({
    transform: affordance.frame,
    path: `${path}.frame`,
    label: "affordance frame",
    collector,
  });

  // Every optional dimension an action law reads is a positive length or angle.
  for (const name of DIMENSIONS) {
    const value: number | undefined = affordance[name];
    const openingRadius: boolean =
      name === "radius" && affordance.kind === "circular-aperture";
    if (
      openingRadius
        ? value === undefined || value <= 0
        : value !== undefined && value <= 0
    )
      collector.push(
        "range",
        `${path}.${name}`,
        `affordance ${name} must be > 0, but was ${value}`,
        value,
      );
  }

  if (affordance.outline !== undefined)
    validateOutline(
      affordance,
      affordance.outline,
      `${path}.outline`,
      collector,
    );

  if (affordance.kind !== "stack-top") {
    if (affordance.extent !== null)
      collector.push(
        "type",
        `${path}.extent`,
        `a "${affordance.kind}" affordance is point-like and must have extent null`,
        affordance.extent,
      );
    return;
  }

  const extent: IAutoMovieVector3[] | null = affordance.extent;
  if (extent === null) {
    collector.push(
      "type",
      `${path}.extent`,
      'a "stack-top" affordance needs an extent polygon (the supporting face)',
      extent,
    );
    return;
  }
  if (extent.length < 3)
    collector.push(
      "type",
      `${path}.extent`,
      `a stack-top extent needs at least 3 points, but had ${extent.length}`,
      extent.length,
    );
  if (
    extent.length >= 3 &&
    prepareConvexHull2D()(extent).length < 3
  )
    collector.push(
      "type",
      `${path}.extent`,
      "stack-top extent points are collinear: they enclose no area",
      extent,
    );
}
