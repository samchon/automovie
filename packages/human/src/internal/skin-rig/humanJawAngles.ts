import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieQuaternionTuple,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

/**
 * Split a jaw's turn into its clinical angles in the engine's order, twist
 * nearest the bone: `R = Rx(twist) Ry(-abduction) Rz(-flexion)`, the jaw's
 * flexion, abduction and twist axes `-z`, `-y` and `x` (Derived, from the
 * jaw joint's axes in `deriveHumanSkinSkeleton`).
 *
 * @param rotation The turn, the AutoMovie frame's quaternion.
 * @param axes Registered forward, up and right in the same frame.
 * @returns The flexion, abduction and twist, degrees.
 */
export function humanJawAngles(
  rotation: AutoMovieQuaternionTuple,
  axes?: [AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple],
): [flexion: number, abduction: number, twist: number] {
  // Conjugating a unit quaternion into the jaw basis rotates only its vector part.
  const vector: AutoMovieVector3Tuple = [rotation[0], rotation[1], rotation[2]];
  const x: number = axes
    ? AutoMovieGeometrySolidVector.dot(axes[0], vector)
    : vector[0];
  const y: number = axes
    ? AutoMovieGeometrySolidVector.dot(axes[1], vector)
    : vector[1];
  const z: number = axes
    ? AutoMovieGeometrySolidVector.dot(axes[2], vector)
    : vector[2];
  const w: number = rotation[3];
  const r00: number = 1 - 2 * (y * y + z * z);
  const r01: number = 2 * (x * y - z * w);
  const r02: number = 2 * (x * z + y * w);
  const r12: number = 2 * (y * z - x * w);
  const r22: number = 1 - 2 * (x * x + y * y);
  return [
    Math.atan2(r01, r00) * DEGREES,
    -Math.asin(Math.max(-1, Math.min(1, r02))) * DEGREES,
    Math.atan2(-r12, r22) * DEGREES,
  ];
}

const DEGREES: number = 180 / Math.PI;
