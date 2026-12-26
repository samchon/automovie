import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieQuaternionTuple } from "@automovie/interface";

/**
 * Split a jaw's turn into its clinical angles in the engine's order, twist
 * nearest the bone: `R = Rx(twist) Ry(-abduction) Rz(-flexion)`, the jaw's
 * flexion, abduction and twist axes `-z`, `-y` and `x` (Derived, from the
 * jaw joint's axes in `HUMAN_SKIN_FACE_AXES`).
 *
 * @param rotation The turn, the AutoMovie frame's quaternion.
 * @returns The flexion, abduction and twist, degrees.
 */
export function humanJawAngles(
  [x, y, z, w]: AutoMovieQuaternionTuple,
): [flexion: number, abduction: number, twist: number] {
  const r00: number = 1 - 2 * (y * y + z * z);
  const r01: number = 2 * (x * y - z * w);
  const r02: number = 2 * (x * z + y * w);
  const r12: number = 2 * (y * z - x * w);
  const r22: number = 1 - 2 * (x * x + y * y);
  return [
    AutoMovieGeometryMath.atan2(r01, r00) * DEGREES,
    0 - AutoMovieGeometryMath.asin(Math.max(-1, Math.min(1, r02))) * DEGREES,
    AutoMovieGeometryMath.atan2(0 - r12, r22) * DEGREES,
  ];
}

const DEGREES: number = 180 / Math.PI;
