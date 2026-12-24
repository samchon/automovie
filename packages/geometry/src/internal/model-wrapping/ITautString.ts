import type { IAutoMovieVector3 } from "@automovie/interface";

/** A string drawn tight round parts. */
export interface ITautString {
  /** The ends of its bars. A closed one does not repeat the first. */
  readonly points: readonly IAutoMovieVector3[];
  /** For each bar the unit direction out of the part that it touches. */
  readonly touches: readonly (IAutoMovieVector3 | null)[];
  /** Metres by which it lies nearer to a part than it may. */
  readonly depth: number;
  /** Metres that it was still moving by when the rounds ended, 0 once it lies still. */
  readonly drift: number;
}
