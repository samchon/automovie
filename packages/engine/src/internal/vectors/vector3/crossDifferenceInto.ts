import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Write the right-handed cross product of two edges sharing an origin into a
 * caller-owned vector.
 *
 * Read both endpoint differences before writing. The target can alias the
 * origin or either endpoint. Edge order determines orientation, and all
 * operands share a coordinate frame.
 */
export function crossDifferenceInto(
  target: IAutoMovieVector3,
  origin: IAutoMovieVector3,
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
): void {
  const ax: number = a.x - origin.x;
  const ay: number = a.y - origin.y;
  const az: number = a.z - origin.z;
  const bx: number = b.x - origin.x;
  const by: number = b.y - origin.y;
  const bz: number = b.z - origin.z;
  const x: number = ay * bz - az * by;
  const y: number = az * bx - ax * bz;
  const z: number = ax * by - ay * bx;
  target.x = x;
  target.y = y;
  target.z = z;
}
