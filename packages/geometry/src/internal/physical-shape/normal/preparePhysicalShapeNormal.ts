import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { expBinary64 } from "../../binary64/binary64Operations/expBinary64";
import { buildPhysicalHullFaces } from "../../convex-hull/physical-hull/buildPhysicalHullFaces";
import { weldDistance } from "../../mesh-topology/weldDistance";
import {
  inverse as inverseQuaternion,
  multiply as multiplyQuaternion,
  rotateVector as rotateVectorQuaternion,
} from "../../rotation/quaternion";
import {
  dot as dotVector3,
  length as lengthVector3,
  normalize as normalizeVector3,
  scale as scaleVector3,
  subtract as subtractVector3,
} from "../../vectors/vector3";

/**
 * Prepare a collider's outward unit normal at a point of its surface.
 *
 * A sphere's runs through its centre and a capsule's from the nearest axis
 * point. A box's or hull's is that of the face the point lies on or least deep
 * under, and of the first such face where several tie.
 *
 * @param blend Width over which a box's or hull's normal turns across an edge,
 *   metres: the give of the material that the caller lays on the shape. The
 *   normal is then the gradient of the smooth maximum of the face planes. Zero
 *   leaves the edges sharp.
 * @returns The reader. It answers `fallback` where the normal has no direction, as
 *   everywhere on a hull whose points span no volume.
 */
export function preparePhysicalShapeNormal(
  shape: IAutoMoviePhysicalShape,
  preparedHull?: IAutoMoviePhysicalHullFaces.IHull,
  blend: number = 0,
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
      const axis: IAutoMovieVector3 = rotateVectorQuaternion(
        multiplyQuaternion(frame.rotation, own.rotation),
        { x: 0, y: 1, z: 0 },
      );
      return (point, fallback) => {
        const along: number = Math.max(
          -halfLength,
          Math.min(
            halfLength,
            dotVector3(
              subtractVector3(point, centre),
              axis,
            ),
          ),
        );
        const middle: IAutoMovieVector3 = scaleVector3(axis, along);
        middle.x = centre.x + middle.x;
        middle.y = centre.y + middle.y;
        middle.z = centre.z + middle.z;
        return radial(point, middle, fallback);
      };
    };
  }
  const planes: readonly IPlane[] =
    shape.kind === "hull"
      ? (preparedHull ?? shape.hull ?? buildPhysicalHullFaces(shape.points, false))
          .faces
      : BOX.map(
          (
            plane: IBoxPlane,
          ): IPlane => ({
            normal: plane.normal,
            offset: shape.halfExtents[plane.axis],
          }),
        );
  if (planes.length === 0) return () => (_point, fallback) => fallback;
  return (frame) => {
    const centre: IAutoMovieVector3 = centreAt(frame);
    const rotation: IAutoMovieQuaternion = multiplyQuaternion(
      frame.rotation,
      own.rotation,
    );
    const inverse: IAutoMovieQuaternion =
      inverseQuaternion(rotation);
    return (point, fallback) => {
      const o: IAutoMovieVector3 = rotateVectorQuaternion(
        inverse,
        subtractVector3(point, centre),
      );
      const heights: number[] = planes.map(
        (plane: IPlane): number =>
          dotVector3(plane.normal, o) - plane.offset,
      );
      const top: number = Math.max(...heights);
      if (blend === 0) {
        // The depth difference changes with the difference of the normals.
        // Tie only within one weld distance of the equal-depth plane.
        const near: number = weldDistance(lengthVector3(point) + lengthVector3(centre));
        const first: IPlane = planes[heights.indexOf(top)]!;
        const face: IPlane = planes.find(({ normal }, i) =>
          top - heights[i]! <= near * lengthVector3(subtractVector3(normal, first.normal)))!;
        return rotateVectorQuaternion(rotation, face.normal);
      }
      let x: number = 0;
      let y: number = 0;
      let z: number = 0;
      for (let k: number = 0; k < planes.length; k++) {
        const plane: IPlane = planes[k]!;
        const weight: number = expBinary64((heights[k]! - top) / blend);
        x += plane.normal.x * weight;
        y += plane.normal.y * weight;
        z += plane.normal.z * weight;
      }
      const sum: IAutoMovieVector3 = { x, y, z };
      return lengthVector3(sum) >
        weldDistance(1)
        ? normalizeVector3(
            rotateVectorQuaternion(rotation, sum),
          )
        : fallback;
    };
  };
}

/** Read the unit direction from `from` to `point`, or `fallback` if none. */
function radial(
  point: IAutoMovieVector3,
  from: IAutoMovieVector3,
  fallback: IAutoMovieVector3,
): IAutoMovieVector3 {
  const r: IAutoMovieVector3 = subtractVector3(point, from);
  return lengthVector3(r) >
    weldDistance(lengthVector3(point) + lengthVector3(from))
    ? normalizeVector3(r)
    : fallback;
}

/**
 * Prepare a shape's world centre from its parent frame.
 *
 * The rotated offset is exclusively owned, so the translation adds in place.
 */
function prepareCentreOfShape(
  shape: IAutoMoviePhysicalShape,
): (frame: IAutoMovieRigidTransform) => IAutoMovieVector3 {
  const local: IAutoMovieVector3 = shape.transform.position;
  return (frame) => {
    const origin: IAutoMovieVector3 = frame.position;
    const centre: IAutoMovieVector3 = rotateVectorQuaternion(
      frame.rotation,
      local,
    );
    centre.x = origin.x + centre.x;
    centre.y = origin.y + centre.y;
    centre.z = origin.z + centre.z;
    return centre;
  };
}

/** An outward unit plane normal and its offset along it, in the shape frame. */
interface IPlane {
  normal: IAutoMovieVector3;
  offset: number;
}

/** Box faces in canonical order: negative then positive X, Y and Z. */
const BOX: readonly IBoxPlane[] = [
  { axis: "x", normal: { x: -1, y: 0, z: 0 } },
  { axis: "x", normal: { x: 1, y: 0, z: 0 } },
  { axis: "y", normal: { x: 0, y: -1, z: 0 } },
  { axis: "y", normal: { x: 0, y: 1, z: 0 } },
  { axis: "z", normal: { x: 0, y: 0, z: -1 } },
  { axis: "z", normal: { x: 0, y: 0, z: 1 } },
];

/** One box face's unit normal and the half-extent axis giving its offset. */
interface IBoxPlane {
  /** Outward unit normal in box-local coordinates. */
  normal: IAutoMovieVector3;

  /** Half-extent axis that supplies the plane's offset. */
  axis: "x" | "y" | "z";
}
