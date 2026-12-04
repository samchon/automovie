import { readBasisQuaternion } from "../../rotation/readBasisQuaternion";

import { scalarFirstQuaternion } from "./scalarFirstQuaternion";

/*
 * Rotation vector (axis times angle, angle in [0, pi]) of a rotation matrix.
 */
export function logarithm(m: number[][]): [number, number, number] {
  // Through the unit quaternion, which stays accurate for small angles.
  const q: [number, number, number, number] = readBasisQuaternion(
    m[0]![0]!,
    m[1]![0]!,
    m[2]![0]!,
    m[0]![1]!,
    m[1]![1]!,
    m[2]![1]!,
    m[0]![2]!,
    m[1]![2]!,
    m[2]![2]!,
    scalarFirstQuaternion,
    undefined,
  );
  const sign: number = q[0]! < 0 ? -1 : 1;
  const x: number = sign * q[1]!;
  const y: number = sign * q[2]!;
  const z: number = sign * q[3]!;
  const s: number = Math.hypot(x, y, z);
  if (s < 1e-15) return [2 * x, 2 * y, 2 * z];
  const angle: number = 2 * Math.atan2(s, sign * q[0]!);
  return [(x / s) * angle, (y / s) * angle, (z / s) * angle];
}
