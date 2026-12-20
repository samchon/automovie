import type { IAutoMovieCompilerLocation } from "./IAutoMovieCompilerLocation";

/** A named declaration. Anonymous children need only their source position. */
export interface IAutoMovieCompilerNode {
  /** Stable identifier within the module's collection. */
  readonly id: string;

  /** Authored position, excluded from the physical value's identity. */
  readonly location: IAutoMovieCompilerLocation;
}
