import type { IAutoMovieQuaternion as Quaternion } from "@automovie/interface";

export function sameAttitude(a: Quaternion, b: Quaternion): boolean {
  return (a.w === b.w && a.x === b.x && a.y === b.y && a.z === b.z) ||
    (a.w === -b.w && a.x === -b.x && a.y === -b.y && a.z === -b.z);
}
