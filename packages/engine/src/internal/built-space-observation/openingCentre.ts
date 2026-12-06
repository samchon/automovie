import type {
  IAutoMovieBuiltBoundary,
  IAutoMovieBuiltOpening,
  IAutoMoviePlanarPoint,
  IAutoMovieVector3,
} from "@automovie/interface";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { add } from "../vectors/vector3/add";
import type { IOpeningCentreBox } from "./IOpeningCentreBox";
import { outlineCentroid } from "../planar-outline/outlineCentroid";
import { polygonBounds } from "../planar-outline/polygonBounds";
import { outlineHull } from "../planar-outline/outlineHull";

/**
 * World centre of one opening's void, or of its host face when uncut, or null
 * when the host boundary states no face to place it on.
 */
export function openingCentre(
  boundary: IAutoMovieBuiltBoundary,
  opening: IAutoMovieBuiltOpening,
): IAutoMovieVector3 | null {
  const face: IAutoMovieBuiltBoundary["face"] = boundary.face;
  if (face === undefined) return null;
  let planar: IAutoMoviePlanarPoint;
  if (opening.profile === undefined) planar = outlineCentroid(face.outline);
  else {
    const box: IOpeningCentreBox = polygonBounds(
      outlineHull(opening.profile),
    );
    planar = { x: (box.min.x + box.max.x) / 2, y: (box.min.y + box.max.y) / 2 };
  }
  return add(
    face.origin,
    rotateVector(face.rotation, {
      x: planar.x,
      y: planar.y,
      z: 0,
    }),
  );
}
