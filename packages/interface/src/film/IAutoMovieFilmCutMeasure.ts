/**
 * How the shots on both sides of a hard cut show the subjects that both declare.
 *
 * The outgoing shot is read at the left of its end and the incoming one at its
 * start. Every value is a fact and no verdict: a crossed line or an equal size may
 * be the choice of the author, who states it in `cut` of the play after the cut.
 */
export interface IAutoMovieFilmCutMeasure {
  /** The play that ends at the cut. */
  readonly outgoing: string;
  /** The play that starts at the cut. */
  readonly incoming: string;
  /** Every subject that both shots declare by the same id. */
  readonly subjects: readonly IAutoMovieFilmCutMeasure.ISubject[];
  /** Every two of these subjects. */
  readonly pairs: readonly IAutoMovieFilmCutMeasure.IPair[];
}

export namespace IAutoMovieFilmCutMeasure {
  export interface ISubject {
    readonly id: string;
    /**
     * The shot whose camera does not have the whole subject in front of it, or in
     * which the subject does not exist at the cut. Null when both cameras have it.
     */
    readonly missing: "outgoing" | "incoming" | "both" | null;
    /**
     * Change of the height in the picture in doublings: 1 is twice as high after
     * the cut, 0 the same and -1 half. Null without a height in both shots.
     */
    readonly size: number | null;
    /** Radians at the subject between the directions to both cameras. Null when it is missing. */
    readonly turn: number | null;
  }

  export interface IPair {
    readonly a: string;
    readonly b: string;
    readonly outgoing: IArrangement;
    readonly incoming: IArrangement;
  }

  /** How one camera sees two subjects. */
  export interface IArrangement {
    /**
     * Side of the camera for one who goes from `a` to `b`. Null when the camera
     * stands above or below their line, when the line is upright, or when one of
     * them is missing. Two different sides mean that the cut crosses the line.
     */
    readonly side: "left" | "right" | null;
    /** The subject farther left in the picture. Null when they overlap from left to right or one is missing. */
    readonly first: string | null;
  }
}
