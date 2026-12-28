import type { IAutoMoviePartSpace } from "@automovie/interface";

/** A space with what stands in for its parts. */
export interface IPartSpaceKey {
  /** The space. */
  readonly space: IAutoMoviePartSpace;

  /** Paths of the parts and openings that bodies of a staging replace. */
  readonly replaced: readonly (readonly string[])[];
}
