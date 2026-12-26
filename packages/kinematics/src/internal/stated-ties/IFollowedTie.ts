import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import type { ITieGround } from "./ITieGround";

/** A stateful tie follower that exposes its once-prepared invariant tie ground. */
export interface IFollowedTie {
  (
    second: number,
    side: AutoMovieCompilerSide,
  ): AutoMovieKinematicsStatementMeasuring.ITied | string;

  /** Invariant topology prepared once for all samples of this coupling. */
  readonly ground: ITieGround;

  /** Changes of coordinate conditions and turns between them. */
  readonly cuts: readonly number[];
}
