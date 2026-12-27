import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieHumanJointName,
  IAutoMovieHumanSharedSkeleton,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Transport the observed transverse direction along an open anatomical path by
 * rotation-minimizing parallel transport between consecutive tangents. A missing phase
 * or reversing tangent has no unique anatomical frame.
 *
 * @reference [three.js](https://github.com/mrdoob/three.js): the frame carried along a
 * curve
 */
export function humanCenterline(
  points: readonly IHumanStation[],
  transverse: IAutoMovieVector3,
): IAutoMovieHumanSharedSkeleton.IStation[] | null {
  const directions: IAutoMovieVector3[] = [];
  for (let i: number = 1; i < points.length; ++i) {
    const direction: IAutoMovieVector3 | null = unit(
      AutoMovieGeometryVector3.subtract(
        points[i]!.position,
        points[i - 1]!.position,
      ),
    );
    if (direction === null) return null;
    directions.push(direction);
  }
  if (!directions.length) return null;
  const stations: IAutoMovieHumanSharedSkeleton.IStation[] = [];
  let reference: IAutoMovieVector3 = transverse;
  for (const point of points) {
    const index: number = stations.length;
    const before: IAutoMovieVector3 | undefined = directions[index - 1];
    const after: IAutoMovieVector3 | undefined = directions[index];
    const tangent: IAutoMovieVector3 | null = before === undefined
      ? after!
      : after === undefined
        ? before
        : unit(AutoMovieGeometryVector3.add(before, after));
    if (tangent === null) return null;
    const previous: IAutoMovieHumanSharedSkeleton.IStation | undefined = stations[index -
      1];
    if (previous !== undefined) {
      const cross: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(
        previous.tangent,
        tangent,
      );
      const sine: number = AutoMovieGeometryMath.hypot(
        cross.x,
        cross.y,
        cross.z,
      );
      const cosine: number = AutoMovieGeometryVector3.dot(
        previous.tangent,
        tangent,
      );
      const axis: IAutoMovieVector3 | null = unit(cross);
      if (axis !== null)
        reference = AutoMovieGeometryQuaternion.rotateVector(
          AutoMovieGeometryQuaternion.prepareAxisAngle(axis)(AutoMovieGeometryMath.atan2(sine, cosine) * 180 / Math.PI),
          reference,
        );
      else if (cosine < 0) return null;
    }
    const normal: IAutoMovieVector3 | null = unit(
      AutoMovieGeometryVector3.cross(
        tangent,
        AutoMovieGeometryVector3.cross(reference, tangent),
      ),
    );
    if (normal === null) return null;
    stations.push({ ...point, tangent, transverse: normal, helpers: [] });
    reference = normal;
  }
  return stations;
}

function unit(v: IAutoMovieVector3): IAutoMovieVector3 | null {
  const length: number = AutoMovieGeometryMath.hypot(v.x, v.y, v.z);
  // Detects arithmetic overflow in vector norm.
  return length > 0 && length < Infinity
    ? { x: v.x / length, y: v.y / length, z: v.z / length }
    : null;
}

interface IHumanStation {
  readonly id: string;
  readonly position: IAutoMovieVector3;
  readonly joints: readonly AutoMovieHumanJointName[];
}
