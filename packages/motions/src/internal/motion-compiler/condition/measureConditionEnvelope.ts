import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readFloorHeading } from "./readFloorHeading";

/**
 * The floor rectangle along a root's left and ahead that holds world points at
 * every given second: the inverse of `placeConditionOutline`, bounded.
 *
 * @returns Its corners in the root's frame, or none when nothing is drawn.
 */
export function measureConditionEnvelope(
  root: (t: number) => IAutoMovieRigidTransform,
  points: (t: number) => readonly IAutoMovieVector3[],
  times: readonly number[],
): IAutoMovieVector3[] {
  let left: number = Infinity;
  let back: number = Infinity;
  let right: number = -Infinity;
  let front: number = -Infinity;
  for (const t of times) {
    const { position, rotation }: IAutoMovieRigidTransform = root(t);
    const heading: number = readFloorHeading(rotation);
    const sine: number = Math.sin(heading);
    const cosine: number = Math.cos(heading);
    for (const point of points(t)) {
      const x: number = point.x - position.x;
      const z: number = point.z - position.z;
      const across: number = x * cosine - z * sine;
      const along: number = x * sine + z * cosine;
      left = Math.min(left, across);
      right = Math.max(right, across);
      back = Math.min(back, along);
      front = Math.max(front, along);
    }
  }
  return left > right
    ? []
    : [
        { x: left, y: 0, z: back },
        { x: right, y: 0, z: back },
        { x: right, y: 0, z: front },
        { x: left, y: 0, z: front },
      ];
}
