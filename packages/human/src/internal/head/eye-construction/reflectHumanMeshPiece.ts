import type { IAutoMovieHumanConstruction } from "@automovie/interface";

/**
 * Reflect a realized mesh piece across the median plane `z = 0`, the exact
 * mirror of the piece without realizing its twin: every vertex keeps its `x`
 * and `y` bit for bit and negates `z`, with the zero sign normalized as the
 * loft mirror normalizes it.
 *
 * The reflection reverses orientation, so each triangle swaps two indices to
 * stay counter-clockwise seen from outside. Vertex order, diagnostics and
 * the piece's other arrays are carried over unchanged.
 *
 * Bitwise this is not the independent mirrored build: the twin's meshing
 * walks its section angles in a frame whose axes are the reflected ones,
 * and libm's sine and cosine do not commute exactly with that negation, so
 * an independent realization departs from the exact mirror by about one ULP
 * on roughly half its vertices. The reflected piece is the mathematically
 * exact mirror — perfectly symmetric where the independent build is not —
 * and the geometric content of both is equal.
 *
 * @param piece The positive side's realized piece.
 * @param name The twin piece's chain name.
 */
export function reflectHumanMeshPiece(
  piece: IAutoMovieHumanConstruction.IPiece,
  name: string,
): IAutoMovieHumanConstruction.IPiece {
  const positions: number[] = new Array<number>(piece.positions.length);
  for (let v: number = 0; v < piece.positions.length; v += 3) {
    positions[v] = piece.positions[v]!;
    positions[v + 1] = piece.positions[v + 1]!;
    const z: number = piece.positions[v + 2]!;
    positions[v + 2] = z === 0 ? 0 : -z;
  }
  const indices: number[] = new Array<number>(piece.indices.length);
  for (let t: number = 0; t < piece.indices.length; t += 3) {
    indices[t] = piece.indices[t]!;
    indices[t + 1] = piece.indices[t + 2]!;
    indices[t + 2] = piece.indices[t + 1]!;
  }
  return {
    name,
    positions,
    indices,
    diagnostics: piece.diagnostics.slice(),
  };
}
