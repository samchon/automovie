import type { IAutoMovieCompilerMotionAudit } from "./IAutoMovieCompilerMotionAudit";
import type { IAutoMovieCompilerMotionPhysics } from "./IAutoMovieCompilerMotionPhysics";

/**
 * What a picture needs beside the played motion of a staging: fluids, effects and
 * measurements of what is displayed.
 */
export interface IAutoMovieCompilerMotion {
  /** Measure what is displayed. */
  readonly audit: IAutoMovieCompilerMotionAudit;

  /** Fluids and effects at a time of their own clock, and measurements of worn cloth. */
  readonly physics: IAutoMovieCompilerMotionPhysics;
}

export declare namespace IAutoMovieCompilerMotion {
  /** An observation on an effect's cue clock. */
  export interface IEffectTime {
    /** Requested seconds, including instants outside the active window. */
    readonly time: number;
  }
}
