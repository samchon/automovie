import type { IAutoMovieVector2, IAutoMovieVector3 } from "@automovie/interface";

import type { IModelForm } from "./IModelForm";

/** The line an outline runs along, piece by piece. */
export interface ICourseLine extends IModelForm.ITrack {
  /** Whether it ends where it starts. */
  readonly closed: boolean;

  readonly pieces: readonly ICourseLine.IPiece[];

  /** Straight lengths each piece needs for some corners of an outline. */
  readonly cuts: (corners: readonly IAutoMovieVector2[]) => readonly number[];
}
export namespace ICourseLine {
  /** One piece, by the way along the whole line. */
  export interface IPiece {
    readonly start: number;
    readonly end: number;

    /**
     * The section at a share of the piece. Where two pieces meet at a corner it lies in the
     * plane that halves their turn.
     */
    readonly at: (share: number) => IPlace;
  }

  /** A section's middle and its corners in the part. */
  export interface IPlace {
    readonly centre: IAutoMovieVector3;
    readonly locate: (corner: IAutoMovieVector2) => IAutoMovieVector3;
  }
}
