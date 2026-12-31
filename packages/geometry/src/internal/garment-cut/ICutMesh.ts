import type { AutoMovieVector2Tuple } from "@automovie/interface";

/** The faces of one piece, whose points are numbered from the first station of its outline. */
export interface ICutMesh {
  /** The stations of the outline and of each hole, then the points of the lines, then those that fill the piece. */
  readonly points: readonly AutoMovieVector2Tuple[];

  /** Counterclockwise faces. */
  readonly faces: readonly (readonly number[])[];

  /** Edges of each line, with those that lie on the outline after the others. */
  readonly edges: readonly (readonly (readonly [number, number])[])[];

  /** The point at each place of a line, or -1 where a dart leaves no cloth. */
  readonly places: readonly (readonly number[])[];
}
