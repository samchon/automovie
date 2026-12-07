import type { IAutoMovieQuaternion } from "@automovie/interface";

/**
 * The angle between two rotations.
 *
 * @param a One rotation.
 * @param b The other.
 * @returns Degrees, in [0, 180].
 */
export function angle(
  a: IAutoMovieQuaternion,
  b: IAutoMovieQuaternion,
): number {
  const sign: number =
    a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w < 0 ? -1 : 1;
  const dx: number = a.x - sign * b.x;
  const dy: number = a.y - sign * b.y;
  const dz: number = a.z - sign * b.z;
  const dw: number = a.w - sign * b.w;
  const sx: number = a.x + sign * b.x;
  const sy: number = a.y + sign * b.y;
  const sz: number = a.z + sign * b.z;
  const sw: number = a.w + sign * b.w;
  return (
    (4 *
      Math.atan2(
        Math.hypot(dx, dy, dz, dw),
        Math.hypot(sx, sy, sz, sw),
      ) *
      180) /
    Math.PI
  );
}
