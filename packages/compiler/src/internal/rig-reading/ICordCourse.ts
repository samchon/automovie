import type { IAutoMovieVector3 } from "@automovie/interface";

/** The centreline of a long part and what lies across it. */
export interface ICordCourse {
  /** Its corners in order. A closed one does not repeat its first corner. */
  readonly corners: readonly IAutoMovieVector3[];

  /** Whether the last corner joins the first. */
  readonly closed: boolean;

  /** Radius of a round cord of the same cross section, metres, where it is thickest. */
  readonly radius: number;

  /** The same where it is thinnest. */
  readonly thinnest: number;

  /**
   * The flat side of each straight piece from a corner to the next, or `null` where one of
   * them bends alike to all sides.
   */
  readonly flat: readonly ICordCourse.ISide[] | null;
}
export namespace ICordCourse {
  /** The flat side of a section that bends more easily out of it than within it. */
  export interface ISide {
    /** Unit direction out of the flat side. */
    readonly out: IAutoMovieVector3;

    /** Metres from one flat side to the other. */
    readonly thickness: number;

    /** Resistance to bending within the flat side over that out of it. */
    readonly stiffer: number;
  }
}
