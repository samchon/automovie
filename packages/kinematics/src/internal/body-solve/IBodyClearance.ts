import type { AutoMovieGeometryBodySolveOperations as Solve } from "@automovie/geometry";

import type { IBodySource } from "./IBodySource";

/** The pairs of parts that one instant keeps apart. */
export interface IBodyClearance {
  readonly source: IBodySource;
  /** Watch the pairs that may come to touch. */
  approach(): void;
  /** Watch the pairs that are too deep, and tell whether one was not watched. */
  touch(): boolean;
  /** The share that the deepest overlap takes of what film shows. */
  share(): number;
}

/** Companion types of {@link IBodyClearance}. */
export namespace IBodyClearance {
  /** An actor whose pose shows where its parts are. */
  export interface IActor {
    readonly actor: number;
    /** The number of its variables. */
    readonly count: number;
    readonly pose: Solve.IArticulatedPose;
  }
}
