import type {
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieEngineQuaternion } from "../../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../../math/AutoMovieEngineVector3";
import { readPhysicalShapeHull } from "../../convex-hull/physical-hull/readPhysicalShapeHull";

/*
 * The outward unit normal of a collider at a point of its surface: a sphere's
 * radius through it, a capsule's from the nearest point of its axis, and, for a
 * box or a hull, the gradient of the smooth maximum of its face planes
 * (`SMOOTH`): the face normals weighed by how near the point lies to each
 * plane. Farther from edges, the closest face dominates; a point that crosses
 * an edge turns its normal continuously from one face's to the next, where a
 * face's own normal would step by their angle. The fallback where the radius or
 * the axis offset has no length.
 * Parameter shape: The collider.
 * Returns: The outward unit normal at the segment's pose, of a point of the
 * surface in that pose's frame, with the direction returned where the normal
 * has no direction. The centre, rotation and the kind's axis, inverse rotation
 * and planes are prepared once; every point retains the original radial checks,
 * plane heights, exponential weights, summation order and normalization.
 */
export function preparePhysicalShapeNormal(
  shape: IAutoMoviePhysicalShape,
): (
  frame: IAutoMovieRigidTransform,
) => (
  point: IAutoMovieVector3,
  fallback: IAutoMovieVector3,
) => IAutoMovieVector3 {
  const own: IAutoMovieRigidTransform = shape.transform;
  const centreAt: (frame: IAutoMovieRigidTransform) => IAutoMovieVector3 =
    prepareCentreOfShape(shape);
  if (shape.kind === "sphere")
    return (frame) => {
    const centre: IAutoMovieVector3 = centreAt(frame);
    return (point, fallback) => radial(point, centre, fallback);
  };
  if (shape.kind === "capsule") {
    const { halfLength } = shape;
    return (frame) => {
      const centre: IAutoMovieVector3 = centreAt(frame);
      const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.multiply(frame.rotation, own.rotation),
        { x: 0, y: 1, z: 0 },
      );
      return (point, fallback) => {
        const along: number = Math.max(
          -halfLength,
          Math.min(
            halfLength,
            AutoMovieEngineVector3.dot(
              AutoMovieEngineVector3.subtract(point, centre),
              axis,
            ),
          ),
        );
        const middle: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
          axis,
          along,
        );
        middle.x = centre.x + middle.x;
        middle.y = centre.y + middle.y;
        middle.z = centre.z + middle.z;
        return radial(point, middle, fallback);
      };
    };
  }
  const planes: readonly IPlane[] =
    shape.kind === "hull"
      ? readPhysicalShapeHull(shape).faces
      : BOX.map(
          (
            plane: IBoxPlane,
          ): IPlane => ({
            normal: plane.normal,
            offset: shape.halfExtents[plane.axis],
          }),
        );
  return (frame) => {
    const centre: IAutoMovieVector3 = centreAt(frame);
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      frame.rotation,
      own.rotation,
    );
    const inverse: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.inverse(rotation);
    return (point, fallback) => {
      const o: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        inverse,
        AutoMovieEngineVector3.subtract(point, centre),
      );
      const heights: number[] = planes.map(
        (plane: IPlane): number =>
          AutoMovieEngineVector3.dot(plane.normal, o) - plane.offset,
      );
      const top: number = Math.max(...heights);
      let x: number = 0;
      let y: number = 0;
      let z: number = 0;
      for (let k: number = 0; k < planes.length; k++) {
        const plane: IPlane = planes[k]!;
        const weight: number = Math.exp(
          (heights[k]! - top) / SMOOTH,
        );
        x += plane.normal.x * weight;
        y += plane.normal.y * weight;
        z += plane.normal.z * weight;
      }
      const sum: IAutoMovieVector3 = { x, y, z };
      return AutoMovieEngineVector3.length(sum) >
        BOUNDARY
        ? AutoMovieEngineVector3.normalize(
            AutoMovieEngineQuaternion.rotateVector(rotation, sum),
          )
        : fallback;
    };
  };
}

/*
 * Preserve the exact radial threshold and borrowed fallback without a per-query
 * closure.
 */
function radial(
  point: IAutoMovieVector3,
  from: IAutoMovieVector3,
  fallback: IAutoMovieVector3,
): IAutoMovieVector3 {
  const r: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(point, from);
  return AutoMovieEngineVector3.length(r) >
    BOUNDARY
    ? AutoMovieEngineVector3.normalize(r)
    : fallback;
}

/*
 * The rotated offset is exclusively owned, so parent translation needs no
 * second vector.
 */
function prepareCentreOfShape(
  shape: IAutoMoviePhysicalShape,
): (frame: IAutoMovieRigidTransform) => IAutoMovieVector3 {
  const local: IAutoMovieVector3 = shape.transform.position;
  return (frame) => {
    const origin: IAutoMovieVector3 = frame.position;
    const centre: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      frame.rotation,
      local,
    );
    centre.x = origin.x + centre.x;
    centre.y = origin.y + centre.y;
    centre.z = origin.z + centre.z;
    return centre;
  };
}

/*
 * An outward unit plane normal and its offset along it, common frame.
 */
interface IPlane {
  normal: IAutoMovieVector3;
  offset: number;
}

/*
 * Canonical face order: negative then positive X, Y and Z, as in the original
 * plane construction.
 */
const BOX: readonly IBoxPlane[] = [
  { axis: "x", normal: { x: -1, y: 0, z: 0 } },
  { axis: "x", normal: { x: 1, y: 0, z: 0 } },
  { axis: "y", normal: { x: 0, y: -1, z: 0 } },
  { axis: "y", normal: { x: 0, y: 1, z: 0 } },
  { axis: "z", normal: { x: 0, y: 0, z: -1 } },
  { axis: "z", normal: { x: 0, y: 0, z: 1 } },
];

/*
 * How wide, metres, a box's or a hull's normal blends across an edge
 * (`physicalShapeNormal`), provisional: half the 10 mm a pressed skin gives, so
 * a face's middle keeps its own normal (a face 30 mm off weighs e^-6 of it) and
 * an edge turns within a fingertip's breadth.
 */
const SMOOTH: number = 0.005;

/*
 * Metres under which a radius or a normal has no direction.
 */
const BOUNDARY: number = 1e-9;

/*
 * Fixed collider geometry can lend only its invariant normal prerequisites.
 */

/*
 * One fixed box face's unit normal and the half-extent axis that gives its
 * offset.
 */
interface IBoxPlane {
  /*
   * The face's outward unit normal in box-local coordinates.
   */
  normal: IAutoMovieVector3;

  /*
   * Which current half extent supplies the plane's offset, metres.
   */
  axis: "x" | "y" | "z";
}
