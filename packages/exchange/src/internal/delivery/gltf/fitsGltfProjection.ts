import { AutoMovieGeometryMath } from "@automovie/geometry";

/** Check vertical, horizontal and depth coefficients at recipient precision. */
export function fitsGltfProjection(
  yfov: number,
  aspect: number,
  near: number,
  far: number,
): boolean {
  const y: number = 1 / AutoMovieGeometryMath.tan(yfov / 2);
  const depth: number = 2 * near / (1 - near / far);
  return yfov > 0 && yfov < Math.PI && [y, y / aspect, depth].every(
    (value: number): boolean => {
      // Detect binary32 conversion overflow of perspective matrix coefficients.
      const encoded: number = Math.fround(value);
      return encoded > 0 && encoded < Infinity;
    },
  );
}
