import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Convert a 3D axis-angle rotation vector between bone-aligned and world-aligned
 * joint rotation frames by orthogonal conjugation `r_world = B r_bone` and
 * `r_bone = B^T r_world`, where `basis` is a row-major 3x3 orthogonal matrix `B`.
 *
 * Ported from google/GNM commit `786bc242b0c37c40009c585baf5de4a3ee1c4539`
 * (`gnm/shape/gnm_xnp.py:1082-1129`, `JointRotationFrame`, Apache-2.0).
 */
export function conjugateJointRotationFrame(
  basis: readonly number[],
  axisAngle: IAutoMovieVector3,
  direction: "boneToWorld" | "worldToBone",
): IAutoMovieVector3 {
  const { x, y, z } = axisAngle;
  if (direction === "boneToWorld") {
    return {
      x: basis[0]! * x + basis[1]! * y + basis[2]! * z,
      y: basis[3]! * x + basis[4]! * y + basis[5]! * z,
      z: basis[6]! * x + basis[7]! * y + basis[8]! * z,
    };
  }
  return {
    x: basis[0]! * x + basis[3]! * y + basis[6]! * z,
    y: basis[1]! * x + basis[4]! * y + basis[7]! * z,
    z: basis[2]! * x + basis[5]! * y + basis[8]! * z,
  };
}
