import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { physicalShapeHull } from "./physicalShapeHull";
import { physicalShapeNormalImplementation } from "./physicalShapeNormalImplementation";
import { physicalShapeSupport } from "./physicalShapeSupport";

/*
 * The outward normal of the shape's supporting plane at a point of its surface
 * that lies nearest a preferred direction.
 *
 * A plane through a point of a convex solid's surface leaves the solid behind
 * it only when its outward normal lies in the solid's normal cone at that point
 * (Rockafellar 1970, Convex Analysis, section 23, the subdifferential of a
 * support function). The cone is one face's normal inside a face, the arc
 * between two faces' normals on a ridge, and the spherical polygon of the faces
 * about a corner. On a sphere's or a capsule's rounded surface it is the one
 * radial normal. Any other plane through the point cuts the solid. So the
 * preferred direction is kept where it lies in the cone, and otherwise the
 * cone's element of greatest dot product with it is taken. That element is a
 * generator or the nearest point of an arc between two generators. Where no
 * plane through the point supports the shape (a point off its surface), the
 * preferred direction is returned as given.
 * Parameter pose: The shape's parent pose, world metres.
 * Parameter shape: The shape.
 * Parameter point: The point of its surface, world metres.
 * Parameter preferred: The preferred outward direction, world, unit.
 * Returns: The supporting plane's outward unit normal, world frame.
 */
export function physicalShapeSupportingNormal(
  pose: IAutoMovieRigidTransform,
  shape: IAutoMoviePhysicalShape,
  point: IAutoMovieVector3,
  preferred: IAutoMovieVector3,
): IAutoMovieVector3 {
  // A plane through the point with this outward normal leaves the shape
  // behind it.
  function supports(normal: IAutoMovieVector3): boolean {
    return (
      AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(
          physicalShapeSupport(pose, shape, normal),
          point,
        ),
        normal,
      ) <= ROUNDING
    );
  }
  if (supports(preferred)) return preferred;

  // The cone's generators: the world normals of the faces the point lies on,
  // or a rounded surface's radial normal.
  const generators: IAutoMovieVector3[] = [];
  const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    pose.rotation,
    shape.transform.rotation,
  );
  const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(rotation),
    AutoMovieEngineVector3.subtract(
      point,
      AutoMovieEngineVector3.add(
        pose.position,
        AutoMovieEngineQuaternion.rotateVector(
          pose.rotation,
          shape.transform.position,
        ),
      ),
    ),
  );
  if (shape.kind === "hull") {
    const hull: IAutoMoviePhysicalHullFaces.IHull = physicalShapeHull(shape);
    for (const face of hull.faces)
      if (
        Math.abs(AutoMovieEngineVector3.dot(face.normal, local) - face.offset) <=
        hull.tolerance
      )
        generators.push(
          AutoMovieEngineQuaternion.rotateVector(rotation, face.normal),
        );
  } else if (shape.kind === "box") {
    for (const axis of AXES) {
      // The half extent along the axis, which has one nonzero coordinate.
      const extent: number =
        axis.x !== 0
          ? shape.halfExtents.x
          : axis.y !== 0
            ? shape.halfExtents.y
            : shape.halfExtents.z;
      if (AutoMovieEngineVector3.dot(axis, local) >= extent - ROUNDING)
        generators.push(AutoMovieEngineQuaternion.rotateVector(rotation, axis));
    }
  } else
    generators.push(
      physicalShapeNormalImplementation.physicalShapeNormal(
        pose,
        shape,
        point,
        preferred,
      ),
    );

  // The cone's nearest element to the preferred direction is a generator or
  // the nearest point on the arc between two of them.
  const candidates: IAutoMovieVector3[] = [...generators];
  generators.forEach((a: IAutoMovieVector3, i: number): void => {
    for (const b of generators.slice(i + 1)) {
      const across: IAutoMovieVector3 = AutoMovieEngineVector3.cross(a, b);
      const length: number = AutoMovieEngineVector3.length(across);
      if (length <= ROUNDING) continue;
      const axis: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
        across,
        1 / length,
      );
      // The preferred direction's projection on the plane of the two, kept
      // where it lies on the arc between them.
      const flat: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        preferred,
        AutoMovieEngineVector3.scale(
          axis,
          AutoMovieEngineVector3.dot(preferred, axis),
        ),
      );
      if (AutoMovieEngineVector3.length(flat) <= ROUNDING) continue;
      const between: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(flat);
      if (
        AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.cross(a, between),
          axis,
        ) >= 0 &&
        AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.cross(between, b),
          axis,
        ) >= 0
      )
        candidates.push(between);
    }
  });
  let best: IAutoMovieVector3 | undefined;
  for (const normal of candidates)
    if (
      supports(normal) &&
      (best === undefined ||
        AutoMovieEngineVector3.dot(normal, preferred) >
          AutoMovieEngineVector3.dot(best, preferred))
    )
      best = normal;
  return best ?? preferred;
}

/*
 * The rounding a supporting plane is read within, metres or a unit vector's
 * length: far above the rounding of world metres, far below any collider's
 * size.
 */
const ROUNDING: number = 1e-8;

/*
 * A box's six face normals in its own frame.
 */
const AXES: readonly IAutoMovieVector3[] = [
  { x: 1, y: 0, z: 0 },
  { x: -1, y: 0, z: 0 },
  { x: 0, y: 1, z: 0 },
  { x: 0, y: -1, z: 0 },
  { x: 0, y: 0, z: 1 },
  { x: 0, y: 0, z: -1 },
];
