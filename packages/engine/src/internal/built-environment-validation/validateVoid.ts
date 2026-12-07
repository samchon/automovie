import type {
  IAutoMovieBoundaryFace,
  IAutoMovieBuiltBoundary,
  IAutoMovieBuiltOpening,
  IAutoMoviePlanarPoint,
  IAutoMovieViolationAppendItemsSink,
} from "@automovie/interface";

import { outlineHull } from "../planar-outline/outlineHull";
import { polygonInside } from "../planar-outline/polygonInside";
import { outlineIsClosed } from "../built-outline/outlineIsClosed";
import { appendRegionDefects } from "../built-outline/appendRegionDefects";

/*
 * One opening's void: its outline and bulges, the region its arc hull encloses,
 * and that hull staying on the host face. Returns the hull when the void itself
 * is usable, or null.
 */
export function validateVoid(
  opening: IAutoMovieBuiltOpening,
  path: string,
  host: IAutoMovieBuiltBoundary | undefined,
  face: IAutoMovieBoundaryFace | undefined,
  collector: IAutoMovieViolationAppendItemsSink,
): IAutoMoviePlanarPoint[] | null {
  if (opening.profile === undefined) return null;
  const profilePath: string = `${path}.profile`;
  if (host !== undefined && host.face === undefined)
    collector.push(
      "type",
      profilePath,
      `opening "${opening.id}" states a void, but its host boundary "${opening.boundary}" declares no face to cut it in`,
      opening.boundary,
    );
  const before: number = collector.items.length;
  outlineIsClosed(
    opening.profile.outline,
    2,
    `${profilePath}.outline`,
    "opening outline",
    collector,
  );
  const bulges: number[] | undefined = opening.profile.bulges;
  if (bulges !== undefined) {
    if (bulges.length !== opening.profile.outline.length)
      collector.push(
        "type",
        `${profilePath}.bulges`,
        `an opening states ${bulges.length} bulges for ${opening.profile.outline.length} edges`,
        bulges.length,
      );
    bulges.forEach((bulge: number, bulgeIndex: number): void => {
      if (Math.abs(bulge) > 1)
        collector.push(
          "range",
          `${profilePath}.bulges[${bulgeIndex}]`,
          `an edge bulge must be within [-1, 1], because an arc longer than a half turn is authored as two edges, but was ${bulge}`,
          bulge,
        );
    });
  }
  // The region an arc encloses is the hull's, not the corner polygon's: two
  // corners and two half turns are a circle, which the corners alone call flat.
  if (collector.items.length !== before) return null;
  const hull: IAutoMoviePlanarPoint[] = outlineHull(
    opening.profile,
  );
  appendRegionDefects(
    hull,
    `${profilePath}.outline`,
    "opening outline",
    collector,
  );
  if (collector.items.length !== before) return null;
  // A missing or malformed host face is already reported on its own path, and
  // repeating it here would only hide the one defect worth acting on.
  if (face !== undefined && polygonInside(hull, face.outline) === false)
    collector.push(
      "range",
      `${profilePath}.outline`,
      `opening "${opening.id}" leaves the face of its host boundary "${opening.boundary}"`,
      opening.profile.outline,
    );
  return hull;
}
