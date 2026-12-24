import type { IAutoMovieCompilerRegistry } from "@automovie/interface";

/** The input of one call. */
export interface IAsked {
  /** The input as a text or a digest. Two inputs have the same one only when they are equal. */
  readonly version: string;

  /** What the input is a version of. */
  readonly identity: string;

  /** Copy the input, for a computation that will run with it. */
  readonly own: () => IAutoMovieCompilerRegistry.IKey<unknown>;
}
