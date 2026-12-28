import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IMeasuringScene } from "../statement-measuring/IMeasuringScene";
import type { ITieGround } from "./ITieGround";

/** A stateful tie follower that exposes its once-prepared invariant tie ground. */
export interface IFollowedTie {
  (
    second: number,
    side: AutoMovieCompilerSide,
  ): AutoMovieKinematicsStatementMeasuring.ITied | string;

  /** The same with the scene in which the members were read, so that whoever measures the law reads none again. */
  readonly look: (
    second: number,
    side: AutoMovieCompilerSide,
  ) => IFollowedTie.ILook | string;

  /** Invariant topology prepared once for all samples of this coupling. */
  readonly ground: ITieGround;

  /** Changes of coordinate conditions and turns of the conditions or one-way sum. */
  readonly cuts: readonly number[];
}
export namespace IFollowedTie {
  /** What a tie remembers at one second, and the bodies as they stand there. */
  export interface ILook {
    readonly tied: AutoMovieKinematicsStatementMeasuring.ITied;
    readonly scene: IMeasuringScene;

    /** What the reading of the scene told. */
    readonly findings: readonly StagedFinding[];
  }
}
