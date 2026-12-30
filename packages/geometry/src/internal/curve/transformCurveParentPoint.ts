import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Carry a bone-frame point into the world.
 *
 * Throws for an unknown bone.
 */
export function transformCurveParentPoint(
  matrices: Map<string, number[]>,
  bone: string,
  point: Readonly<AutoMovieVector3Tuple>,
): Readonly<AutoMovieVector3Tuple> {
  const matrix = matrices.get(bone);
  if (!matrix) throw new Error("Unknown bone");
  const x: number = point[0];
  const y: number = point[1];
  const z: number = point[2];
  const wx: number = matrix[0]! * x + matrix[4]! * y + matrix[8]! * z + matrix[12]!;
  const wy: number = matrix[1]! * x + matrix[5]! * y + matrix[9]! * z + matrix[13]!;
  const wz: number = matrix[2]! * x + matrix[6]! * y + matrix[10]! * z + matrix[14]!;
  if (!Number.isFinite(wx) || !Number.isFinite(wy) || !Number.isFinite(wz))
    throw new Error("Transformed curve point must remain finite");
  return [wx, wy, wz];
}
