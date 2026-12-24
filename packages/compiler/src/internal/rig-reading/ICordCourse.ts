import type { IAutoMovieVector3 } from "@automovie/interface";

/** The centreline of a long part and what lies across it. */
export interface ICordCourse {
  /** Its corners in order. A closed one does not repeat its first corner. */
  readonly corners: readonly IAutoMovieVector3[];

  /** Whether the last corner joins the first. */
  readonly closed: boolean;

  /** Radius of a round cord of the same cross section, metres. */
  readonly radius: number;

  /** The flat side, or `null` where its section is as thick as it is wide. */
  readonly flat: ICordCourse.IFlat | null;
}
export namespace ICordCourse {
  /** A section that is wider than it is thick. */
  export interface IFlat {
    /** Unit direction out of the flat side. */
    readonly out: IAutoMovieVector3;

    /** Width over thickness. */
    readonly ratio: number;
  }
}
