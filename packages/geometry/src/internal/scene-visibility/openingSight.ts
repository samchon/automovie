import type {
  IAutoMovieBoundaryFace,
  IAutoMovieBuiltBoundary,
  IAutoMovieBuiltOpening,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion as Q } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 as V } from "../../math/algebra/AutoMovieGeometryVector3";
import { hypotBinary64 } from "../binary64/binary64Operations";
import { prepareVertices } from "../convex-hull/planarHull/prepareVertices";
import { outlineHull } from "../planar-outline/outlineHull";
import type { ISightCone } from "./ISightCone";
import { SIGHT_SLACK } from "./SIGHT_SLACK";
import { buildSightCone } from "./buildSightCone";

const ring = prepareVertices("x", "y");

/**
 * The directions in which a camera can look through one opening, or null for
 * every direction.
 *
 * A line through the opening meets its void, so the cone is taken around the
 * void with the depth of the wall. That depth is laid on both sides of the
 * face, because spaces may border the wall on either. An opening without a
 * profile lies somewhere in its face. One without a face, or around the camera,
 * bounds nothing.
 */
export function openingSight(
  boundary: IAutoMovieBuiltBoundary,
  opening: IAutoMovieBuiltOpening,
  camera: IAutoMovieVector3,
): ISightCone | null {
  const face: IAutoMovieBoundaryFace | undefined = boundary.face;
  if (face === undefined) return null;
  const outline: IAutoMovieVector2[] = ring(
    opening.profile === undefined ? face.outline : outlineHull(opening.profile),
  );
  const eye: IAutoMovieVector3 = Q.rotateVector(
    Q.inverse(face.rotation),
    V.subtract(camera, face.origin),
  );
  // The side of the void on which the camera stands farthest out.
  let gap: number = Math.abs(eye.z) - face.thickness;
  let axis: IAutoMovieVector3 = { x: 0, y: 0, z: eye.z > 0 ? -1 : 1 };
  outline.forEach((from, index) => {
    const to: IAutoMovieVector2 = outline[(index + 1) % outline.length]!;
    const length: number = hypotBinary64(to.x - from.x, to.y - from.y);
    const inward = {
      x: (from.y - to.y) / length,
      y: (to.x - from.x) / length,
      z: 0,
    };
    const outside: number =
      inward.x * (from.x - eye.x) + inward.y * (from.y - eye.y);
    if (outside > gap) {
      gap = outside;
      axis = inward;
    }
  });
  const directions: IAutoMovieVector3[] = outline.flatMap((corner) =>
    [-face.thickness, face.thickness].map((z) => ({
      x: corner.x - eye.x,
      y: corner.y - eye.y,
      z: z - eye.z,
    })),
  );
  if (gap <= SIGHT_SLACK * Math.max(...directions.map(V.length))) return null;
  return buildSightCone(
    directions.map((direction) => Q.rotateVector(face.rotation, direction)),
    Q.rotateVector(face.rotation, axis),
  );
}
