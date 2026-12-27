import type {
  IAutoMoviePrincipalTensorFrame,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { physicalPrincipalAxes } from "../physical-mass-properties/physicalPrincipalAxes";
import { add } from "../vectors/vector3/add";
import { cross } from "../vectors/vector3/cross";
import { dot } from "../vectors/vector3/dot";
import { scale } from "../vectors/vector3/scale";

/**
 * The volume, centroid and principal moments per unit mass of what a closed surface
 * encloses, whether it is convex or not.
 *
 * Each triangle makes a tetrahedron with one corner of the surface. The second moment of
 * a tetrahedron about a corner is its volume over twenty times the squares of the three
 * other corners and of their sum, which is exact. A surface without a volume has zeros.
 *
 * @param triangles Nine numbers each, outward, in metres.
 */
export function closedMoments(triangles: ArrayLike<number>): {
  readonly volume: number;
  readonly centroid: IAutoMovieVector3;
  readonly unit: IAutoMovieVector3;
  readonly inertiaRotation: IAutoMovieQuaternion;
} {
  const empty = {
    volume: 0,
    centroid: { x: 0, y: 0, z: 0 },
    unit: { x: 0, y: 0, z: 0 },
    inertiaRotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  if (triangles.length === 0) return empty;
  // Near the surface the squares keep the digits that a far origin would take.
  const origin: IAutoMovieVector3 = {
    x: triangles[0]!,
    y: triangles[1]!,
    z: triangles[2]!,
  };
  let volume: number = 0;
  let first: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  let [xx, yy, zz, xy, xz, yz]: number[] = [0, 0, 0, 0, 0, 0];
  for (let at: number = 0; at < triangles.length; at += 9) {
    const [a, b, c]: readonly IAutoMovieVector3[] = [at, at + 3, at + 6].map(
      (corner): IAutoMovieVector3 => ({
        x: triangles[corner]! - origin.x,
        y: triangles[corner + 1]! - origin.y,
        z: triangles[corner + 2]! - origin.z,
      }),
    );
    const own: number = dot(a!, cross(b!, c!)) / 6;
    const sum: IAutoMovieVector3 = add(add(a!, b!), c!);
    volume += own;
    first = add(first, scale(sum, own / 4));
    for (const p of [a!, b!, c!, sum]) {
      xx! += own / 20 * p.x * p.x;
      yy! += own / 20 * p.y * p.y;
      zz! += own / 20 * p.z * p.z;
      xy! += own / 20 * p.x * p.y;
      xz! += own / 20 * p.x * p.z;
      yz! += own / 20 * p.y * p.z;
    }
  }
  if (!(volume > 0)) return empty;
  const middle: IAutoMovieVector3 = scale(first, 1 / volume);
  const x: number = xx! / volume - middle.x * middle.x;
  const y: number = yy! / volume - middle.y * middle.y;
  const z: number = zz! / volume - middle.z * middle.z;
  const across: number = middle.x * middle.y - xy! / volume;
  const along: number = middle.x * middle.z - xz! / volume;
  const up: number = middle.y * middle.z - yz! / volume;
  const { moments, rotation }: IAutoMoviePrincipalTensorFrame = physicalPrincipalAxes(
    [
      [y + z, across, along],
      [across, x + z, up],
      [along, up, x + y],
    ],
  );
  return {
    volume,
    centroid: add(origin, middle),
    unit: moments,
    inertiaRotation: rotation,
  };
}
