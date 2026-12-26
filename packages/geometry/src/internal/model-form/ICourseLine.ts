import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The line an outline runs along, piece by piece. */
export interface ICourseLine {
  readonly length: number;

  readonly at: (distance: number) => IAutoMovieRigidTransform;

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

    /**
     * Whether the line turns back on itself behind this piece. No plane halves such a turn,
     * so this piece ends square and the next one begins square in the same place.
     */
    readonly turnsBack: boolean;
  }

  /** A section's middle and its corners in the part. */
  export interface IPlace {
    readonly centre: IAutoMovieVector3;
    readonly locate: (corner: IAutoMovieVector2) => IAutoMovieVector3;
  }
}
