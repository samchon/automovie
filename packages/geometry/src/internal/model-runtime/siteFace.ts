import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readPhysicalShapeHull } from "../convex-hull/physical-hull/readPhysicalShapeHull";
import { prepareVertices } from "../convex-hull/planarHull/prepareVertices";
import type { IModelForm } from "../model-form/IModelForm";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import type { prepareRelative } from "../rigid-transforms/rigidTransform/prepareRelative";
import { compose } from "../rigid-transforms/transform/compose";
import { boxCorners } from "../vectors/vector3/boxCorners";
import { scale } from "../vectors/vector3/scale";

/** The cell face in the site's plane. A wall bears on it from the other side. */
export function siteFace(
  local: ReturnType<typeof prepareRelative>, placement: IAutoMovieTransform, form: IModelForm,
  wall: boolean, originError: number,
): IAutoMovieVector3[] {
  const solid = form.solid;
  if (!solid || (solid.kind !== "box" && solid.kind !== "hull"))
    throw new RangeError("A support or wall needs a flat contact face");
  const world = compose(placement, form.frame);
  const frame = local({
    position: world.translation,
    rotation: world.rotation,
  });
  const project = preparePoint(frame);
  const vertices = solid.kind === "box"
    ? boxCorners(scale(solid.halfExtents, -1), solid.halfExtents)
    : readPhysicalShapeHull(solid).vertices;
  const points: IAutoMovieVector3[] = [];
  let highest = -Infinity;
  let magnitude = Math.abs(frame.position.y);
  for (const vertex of vertices) {
    const point = project(vertex);
    highest = Math.max(highest, wall ? -point.y : point.y);
    magnitude =
      Math.max(magnitude, Math.abs(vertex.x), Math.abs(vertex.y), Math.abs(vertex.z));
    points.push(point);
  }
  // Only absorb roundoff in the two frame products and the quaternion rotation.
  const error = 64 * Number.EPSILON * magnitude;
  if (Math.abs(highest) > error + originError)
    throw new RangeError("The site plane must coincide with a face");
  const ring = prepareVertices("x", "z")(
    points.filter((p) => highest - (wall ? -p.y : p.y) <= error),
  );
  if (ring.length < 3)
    throw new RangeError("A corner or edge cannot support an area");
  return ring.map(({ x, z }) => ({ x, y: 0, z }));
}
