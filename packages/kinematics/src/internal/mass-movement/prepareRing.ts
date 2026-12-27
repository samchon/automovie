import { AutoMovieGeometryMath } from "@automovie/geometry";

/** Directions at equal angles about the upright, by their sines and cosines. */
export function prepareRing(
  count: number,
): readonly { readonly cos: number; readonly sin: number }[] {
  return Array.from({ length: count }, (_, side) => {
    const angle: number = (2 * Math.PI * side) / count;
    return {
      cos: AutoMovieGeometryMath.cos(angle),
      sin: AutoMovieGeometryMath.sin(angle),
    };
  });
}
