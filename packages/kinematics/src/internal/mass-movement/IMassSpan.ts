import type { AutoMovieCompilerSide } from "@automovie/interface";

/** A part of a phase in which every curve from outside is one cubic, in seconds. */
export interface IMassSpan {
  readonly begin: number;
  readonly end: number;
  /** Side of an instantaneous force reading at a knot. */
  readonly side?: AutoMovieCompilerSide;
}
