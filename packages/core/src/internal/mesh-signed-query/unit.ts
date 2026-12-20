import { AutoMovieGeometryMath } from "@automovie/geometry";
const overflowsBinary64 = AutoMovieGeometryMath.overflowsBinary64;

export function unit(vector: readonly number[]): number[] {
  const length: number = Math.hypot(...vector);
  if (length <= 0 || overflowsBinary64(length))
    throw new Error(
      "Signed mesh features need nonzero normals without overflow.",
    );
  return vector.map((value: number): number => value / length);
}
