import type { IAutoMovieVector3 } from "@automovie/interface";

/** The bone of one joint of a skin at rest, in straight pieces. */
export interface ISkinBone {
  /** The joint of the skin that carries the bone. */
  readonly joint: string;

  /** The pieces, metres in the frame of the mesh's rest positions. */
  readonly pieces: readonly {
    /** Where the piece starts. */
    readonly from: IAutoMovieVector3;

    /** Where it ends. */
    readonly to: IAutoMovieVector3;
  }[];
}
