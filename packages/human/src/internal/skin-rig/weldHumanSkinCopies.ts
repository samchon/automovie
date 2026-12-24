import { AutoMovieGeometryMath } from "@automovie/geometry";

/** The first vertex at the place of each vertex of a skin. */
export function weldHumanSkinCopies(positions: ArrayLike<number>): Int32Array {
  const first: number[] = [];
  return Int32Array.from(
    AutoMovieGeometryMath.weldMeshVertices(positions).vertices,
    (place: number, vertex: number): number => (first[place] ??= vertex),
  );
}
