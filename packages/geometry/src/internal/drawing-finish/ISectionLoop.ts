import type { IAutoMovieVector2 } from "@automovie/interface";

/** One closed line carried along an axis: the outside of a body, or a hollow in it. */
export interface ISectionLoop {
  /** From the lowest up, each with as many points as the first and round in the same direction. */
  readonly rows: readonly ISectionLoop.IRow[];
}

export namespace ISectionLoop {
  export interface IRow {
    /** Metres along the axis. */
    readonly at: number;
    readonly ring: readonly IAutoMovieVector2[];
  }
}
