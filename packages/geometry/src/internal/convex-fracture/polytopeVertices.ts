import {
  MOTION_KEY_ONE,
  MOTION_KEY_ZERO,
} from "../exact-polynomials/motionKeyFraction";
import { type IPlane } from "./IPlane";
import { type IPoint } from "./IPoint";
import { cross } from "./cross";
import { dot } from "./dot";
import { pointKey } from "./pointKey";
import { side } from "./side";
import { slideToPlane } from "./slideToPlane";
import { subtract } from "./subtract";

const ZERO: IPoint = {
  x: MOTION_KEY_ZERO,
  y: MOTION_KEY_ZERO,
  z: MOTION_KEY_ZERO,
};
const AXES: readonly IPoint[] = [
  { ...ZERO, x: MOTION_KEY_ONE },
  { ...ZERO, y: MOTION_KEY_ONE },
  { ...ZERO, z: MOTION_KEY_ONE },
];

/**
 * All corners of the bounded solid that planes enclose, exactly.
 *
 * An inner point slides to a plane, along it to an edge and along the edge to a
 * corner. From each corner every edge of the solid is walked to its other end;
 * the edges of a convex solid connect all of its corners.
 */
export function polytopeVertices(
  planes: readonly IPlane[],
  inside: IPoint,
): IPoint[] {
  const nonzero = (vector: IPoint): boolean =>
    dot(vector, vector).numerator !== 0n;
  const touching = (point: IPoint): IPlane[] =>
    planes.filter((plane: IPlane): boolean => side(plane, point) === 0);
  const wall: IPoint = slideToPlane(planes, inside, planes[0]!.normal)!;
  const face: IPoint = touching(wall)[0]!.normal;
  const along: IPoint = AXES.map(
    (axis: IPoint): IPoint => cross(face, axis),
  ).find(nonzero)!;
  const ridge: IPoint = slideToPlane(planes, wall, along)!;
  const edge: IPoint = touching(ridge)
    .map((plane: IPlane): IPoint => cross(face, plane.normal))
    .find(nonzero)!;
  const first: IPoint = slideToPlane(planes, ridge, edge)!;
  const found: Map<string, IPoint> = new Map([[pointKey(first), first]]);
  // A map visits the corners added during its own iteration.
  for (const corner of found.values()) {
    const around: IPlane[] = touching(corner);
    for (let i: number = 0; i < around.length; i++)
      for (let j: number = i + 1; j < around.length; j++) {
        const line: IPoint = cross(around[i]!.normal, around[j]!.normal);
        if (!nonzero(line)) continue;
        for (const direction of [line, subtract(ZERO, line)]) {
          if (
            around.some(
              (plane: IPlane): boolean =>
                dot(plane.normal, direction).numerator > 0n,
            )
          )
            continue;
          const next: IPoint = slideToPlane(planes, corner, direction)!;
          const key: string = pointKey(next);
          if (!found.has(key)) found.set(key, next);
        }
      }
  }
  return [...found.values()];
}
