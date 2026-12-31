import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedCamera,
  IAutoMovieVector3,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

import type { IPairPlacement } from "./IPairPlacement";
import { regionCentre } from "./regionCentre";

/**
 * Place a camera that shows the centres of two regions at two picture points.
 *
 * Every position that sees both centres under one angle lies on a torus about
 * the line that joins them: Lino and Christie, "Intuitive and Efficient Camera
 * Control with the Toric Space", ACM Transactions on Graphics 34(4), 2015.
 * `theta` runs on its circle from the first region to the second and is twice
 * the angle at the second one, `phi` raises the camera above the plane of the
 * regions. The rotation follows from the two directions. The camera stands on
 * the side that shows the regions in the asked order without turning over.
 *
 * Null when the centres coincide, when they lie along the up guide, or when one
 * is outside the clipping planes.
 */
export function fitPair(
  input: Pick<IPairPlacement, "points" | "projection" | "gate">,
  work?: IAutoMovieWorkObserver,
): IAutoMovieResolvedCamera | null {
  const v: typeof AutoMovieGeometryVector3 = AutoMovieGeometryVector3;
  const { rays, angle, theta, phi, up } = input.gate;
  work?.debit("operations", input.points[0].length);
  const first: IAutoMovieVector3 | null = regionCentre(input.points[0]);
  work?.debit("operations", input.points[1].length);
  const second: IAutoMovieVector3 | null = regionCentre(input.points[1]);
  if (!first || !second) return null;
  const line: IAutoMovieVector3 = v.subtract(second, first);
  const length: number = v.length(line);
  if (length === 0) return null;
  const along: IAutoMovieVector3 =
    length < Infinity
      ? { x: line.x / length, y: line.y / length, z: line.z / length }
      : v.normalize(line);
  const beside: IAutoMovieVector3 = v.cross(along, up);
  const besideLength: number = v.length(beside);
  if (besideLength === 0) return null;
  const besideUnit: IAutoMovieVector3 =
    besideLength < Infinity
      ? {
          x: beside.x / besideLength,
          y: beside.y / besideLength,
          z: beside.z / besideLength,
        }
      : v.normalize(beside);
  const sideSign: 1 | -1 =
    input.gate.sideSign ?? (v.cross(rays[0], rays[1]).y > 0 ? -1 : 1);
  const side: IAutoMovieVector3 = v.scale(besideUnit, sideSign);
  const above: IAutoMovieVector3 = v.cross(besideUnit, along);
  const cosPhi: number = input.gate.cosPhi ?? AutoMovieGeometryMath.cos(phi);
  const sinPhi: number = input.gate.sinPhi ?? AutoMovieGeometryMath.sin(phi);
  const away: IAutoMovieVector3 = v.add(
    v.scale(side, cosPhi),
    v.scale(above, sinPhi),
  );

  const inner: number = Math.PI - angle - theta / 2;
  const cosInner: number =
    input.gate.cosInner ?? AutoMovieGeometryMath.cos(inner);
  const sinInner: number =
    input.gate.sinInner ?? AutoMovieGeometryMath.sin(inner);
  const radius: number =
    input.gate.radiusRatio !== undefined
      ? length * input.gate.radiusRatio
      : (length * AutoMovieGeometryMath.sin(theta / 2)) /
        AutoMovieGeometryMath.sin(angle);
  const position: IAutoMovieVector3 = v.add(
    first,
    v.scale(v.add(v.scale(along, cosInner), v.scale(away, sinInner)), radius),
  );
  // Own-arithmetic overflow check on camera position reconstruction.
  if (
    Math.abs(position.x) === Infinity ||
    Math.abs(position.y) === Infinity ||
    Math.abs(position.z) === Infinity
  )
    return null;

  // One rotation takes both rays to both directions, because the angle is equal.
  function frame(
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
  ): IAutoMovieQuaternion {
    const n: IAutoMovieVector3 = v.normalize(v.cross(a, b));
    return AutoMovieGeometryMath.quaternionFromBasis(a, v.cross(n, a), n);
  }
  const toFirst: IAutoMovieVector3 = v.subtract(first, position);
  const toSecond: IAutoMovieVector3 = v.subtract(second, position);
  const firstLength: number = v.length(toFirst);
  const secondLength: number = v.length(toSecond);
  const dirFirst: IAutoMovieVector3 =
    firstLength > 0 && firstLength < Infinity
      ? {
          x: toFirst.x / firstLength,
          y: toFirst.y / firstLength,
          z: toFirst.z / firstLength,
        }
      : v.normalize(toFirst);
  const dirSecond: IAutoMovieVector3 =
    secondLength > 0 && secondLength < Infinity
      ? {
          x: toSecond.x / secondLength,
          y: toSecond.y / secondLength,
          z: toSecond.z / secondLength,
        }
      : v.normalize(toSecond);
  const inverseRayFrame: IAutoMovieQuaternion =
    input.gate.inverseRayFrame ??
    AutoMovieGeometryQuaternion.inverse(frame(rays[0], rays[1]));
  const rotation: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.normalize(
    AutoMovieGeometryQuaternion.multiply(
      frame(dirFirst, dirSecond),
      inverseRayFrame,
    ),
  );
  const { near, far } = input.projection;
  const depthFirst: number = -rays[0].z * firstLength;
  const depthSecond: number = -rays[1].z * secondLength;
  return depthFirst >= near && depthFirst <= far &&
    depthSecond >= near && depthSecond <= far
    ? { position, rotation }
    : null;
}
