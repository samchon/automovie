import { AutoMovieGeometryMath, AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieResolvedCamera, IAutoMovieVector3 } from "@automovie/interface";

import type { IPairPlacement } from "./IPairPlacement";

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
): IAutoMovieResolvedCamera | null {
  const v: typeof AutoMovieGeometryVector3 = AutoMovieGeometryVector3;
  const { rays, angle, theta, phi, up } = input.gate;
  const [first, second] = [middle(input.points[0]), middle(input.points[1])];
  if (!first || !second) return null;
  const line: IAutoMovieVector3 = v.subtract(second, first);
  const length: number = v.length(line);
  if (!(length > 0)) return null;
  const along: IAutoMovieVector3 = v.normalize(line);
  const beside: IAutoMovieVector3 = v.cross(along, up);
  if (!(v.length(beside) > 0)) return null;
  const normal: IAutoMovieVector3 = v.cross(rays[0], rays[1]);
  const side: IAutoMovieVector3 = v.scale(v.normalize(beside), normal.y > 0 ? -1 : 1);
  const above: IAutoMovieVector3 = v.cross(v.normalize(beside), along);
  const away: IAutoMovieVector3 = v.add(v.scale(side, Math.cos(phi)), v.scale(above, Math.sin(phi)));

  const inner: number = Math.PI - angle - theta / 2;
  const radius: number = length * Math.sin(theta / 2) / Math.sin(angle);
  const position: IAutoMovieVector3 = v.add(first, v.scale(
    v.add(v.scale(along, Math.cos(inner)), v.scale(away, Math.sin(inner))), radius));
  // Own-arithmetic overflow check on camera position reconstruction.
  if (Math.abs(position.x) === Infinity || Math.abs(position.y) === Infinity || Math.abs(position.z) === Infinity) return null;

  // One rotation takes both rays to both directions, because the angle is equal.
  function frame(a: IAutoMovieVector3, b: IAutoMovieVector3): IAutoMovieQuaternion {
    const n: IAutoMovieVector3 = v.normalize(v.cross(a, b));
    return AutoMovieGeometryMath.quaternionFromBasis(a, v.cross(n, a), n);
  }
  const directions: readonly IAutoMovieVector3[] = [first, second].map((point): IAutoMovieVector3 =>
    v.normalize(v.subtract(point, position)));
  const rotation: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.normalize(AutoMovieGeometryQuaternion.multiply(
    frame(directions[0]!, directions[1]!), AutoMovieGeometryQuaternion.inverse(frame(rays[0], rays[1]))));
  const { near, far } = input.projection;
  for (const [i, point] of [first, second].entries()) {
    const depth: number = -rays[i]!.z * v.length(v.subtract(point, position));
    if (!(depth >= near && depth <= far)) return null;
  }
  return { position, rotation };
}

/** The centre of the points' bounds. */
function middle(points: readonly IAutoMovieVector3[]): IAutoMovieVector3 | null {
  if (!points.length) return null;
  function centre(axis: "x" | "y" | "z"): number {
    const values: number[] = points.map((point): number => point[axis]);
    return Math.min(...values) / 2 + Math.max(...values) / 2;
  }
  return { x: centre("x"), y: centre("y"), z: centre("z") };
}
