import type {
  IAutoMoviePrincipalTensorFrame,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { add } from "../vectors/vector3/add";
import { cross } from "../vectors/vector3/cross";
import { length } from "../vectors/vector3/length";
import { scale } from "../vectors/vector3/scale";
import { subtract } from "../vectors/vector3/subtract";
import { physicalPrincipalAxes } from "./physicalPrincipalAxes";

/**
 * The area, centroid and principal moments per unit mass of a mass that lies evenly on
 * flat convex faces, open or closed.
 *
 * The second moment of a triangle about a point is its mass over twelve times the squares
 * of its corners and of their sum, which is exact. A set of faces without an area has
 * zeros.
 */
export function surfaceMoments(
  faces: readonly (readonly IAutoMovieVector3[])[],
): {
  readonly area: number;
  readonly centroid: IAutoMovieVector3;
  readonly unit: IAutoMovieVector3;
  readonly inertiaRotation: IAutoMovieQuaternion;
} {
  const origin: IAutoMovieVector3 = faces[0]?.[0] ?? { x: 0, y: 0, z: 0 };
  let area: number = 0;
  let first: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  let [xx, yy, zz, xy, xz, yz] = [0, 0, 0, 0, 0, 0];
  for (const loop of faces)
    for (let i: number = 2; i < loop.length; ++i) {
      // Near the faces the squares keep the digits that a far origin would take.
      const [a, b, c] = [loop[0]!, loop[i - 1]!, loop[i]!].map((p) =>
        subtract(p, origin),
      ) as
        [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3];
      const sum: IAutoMovieVector3 = add(add(a, b), c);
      const own: number = length(cross(subtract(b, a), subtract(c, a))) / 2;
      area += own;
      first = add(first, scale(sum, own / 3));
      for (const p of [a, b, c, sum]) {
        xx += own / 12 * p.x * p.x;
        yy += own / 12 * p.y * p.y;
        zz += own / 12 * p.z * p.z;
        xy += own / 12 * p.x * p.y;
        xz += own / 12 * p.x * p.z;
        yz += own / 12 * p.y * p.z;
      }
    }
  if (!(area > 0))
    return {
      area: 0, centroid: origin,
      unit: { x: 0, y: 0, z: 0 }, inertiaRotation: { x: 0, y: 0, z: 0, w: 1 },
    };
  const middle: IAutoMovieVector3 = scale(first, 1 / area);
  const x: number = xx / area - middle.x * middle.x;
  const y: number = yy / area - middle.y * middle.y;
  const z: number = zz / area - middle.z * middle.z;
  const across: number = middle.x * middle.y - xy / area;
  const along: number = middle.x * middle.z - xz / area;
  const up: number = middle.y * middle.z - yz / area;
  const { moments, rotation }: IAutoMoviePrincipalTensorFrame = physicalPrincipalAxes(
    [
      [y + z, across, along],
      [across, x + z, up],
      [along, up, x + y],
    ],
  );
  return {
    area,
    centroid: add(origin, middle),
    unit: moments,
    inertiaRotation: rotation,
  };
}
