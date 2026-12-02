import type { IAutoMovieFootprintRing } from "@automovie/interface";
import { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieEngineSpace } from "../../space";

/*
 * Ask hole vertices against the outer ring and outer vertices against the hole
 * for boundary classification.
 *
 * Both directions catch flush hole edges and reflex outer vertices touching
 * hole edges.
 *
 * Containment is a caller premise; this vertex-boundary test is not a generic
 * segment intersection solver.
 *
 * The boolean answers contact between already nested admitted rings.
 *
 * H/O vertices each perform the other ring's classification, O(HO) worst-case.
 *
 * FootprintRingPlacement shares the canonical boundary policy with space
 * queries.
 *
 * Rings are borrowed and only a boolean escapes.
 */
export function ringsTouch(
  hole: IAutoMovieFootprintRing,
  outer: IAutoMovieFootprintRing,
): boolean {
  const outerPlacement = AutoMovieEngineSpace.prepareFootprintRingPlacement(outer);
  if (hole.points.some(
    (point: IAutoMovieVector3): boolean =>
      outerPlacement(point.x, point.z) === "boundary",
  )) return true;
  const holePlacement = AutoMovieEngineSpace.prepareFootprintRingPlacement(hole);
  return outer.points.some(
    (point: IAutoMovieVector3): boolean =>
      holePlacement(point.x, point.z) === "boundary",
  );
}
