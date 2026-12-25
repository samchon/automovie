import type { IAutoMovieVector3 } from "@automovie/interface";

/** What a movement lacks to the whole turns that a goal states. */
export interface IMissingTurns {
  /** Whole turns that are missing, negative for the other way about `axis`. */
  readonly count: number;

  /** The unit axis in the world at the second of the goal. */
  readonly axis: IAutoMovieVector3;

  /** Every coordinate that turns the wanted frame about this axis. */
  readonly givers: readonly IMissingTurns.IGiver[];
}
export namespace IMissingTurns {
  /** A coordinate whose whole turns leave the pose as it is. */
  export interface IGiver {
    /** Number of the body. */
    readonly body: number;

    /** Number of the coordinate. */
    readonly coordinate: number;

    /** Whether a rising value turns with the axis, 1, or against it, -1. */
    readonly sign: 1 | -1;
  }
}
