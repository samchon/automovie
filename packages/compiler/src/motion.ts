import type {
  IAutoMovieCompilerResult,
  IAutoMovieMotionInterval,
  IAutoMovieMotionPerformance,
  IAutoMovieMotionPlan,
} from "@automovie/interface";

import type { AutoMovieCompiler } from "./index";

/** Install kinematics independently of a scene, camera or edit. */
export declare namespace AutoMovieCompilerMotion {
  function from(source: AutoMovieCompiler.IEntry | AutoMovieCompiler.IPin): IQueries;

  interface IQueries {
    /** Admit a standalone program. Each binding makes a distinct placement. */
    program(programId: string): IAutoMovieCompilerResult<IAutoMovieMotionPlan>;
    /** Film interval of one performer or the whole performance when omitted. */
    extent(performanceId: string, performerId?: string): IAutoMovieCompilerResult<IAutoMovieMotionInterval>;
    /** Film seconds after resolving the requested action occurrence. */
    instant(performanceId: string, cue: IAutoMovieMotionPerformance.ICue): IAutoMovieCompilerResult<number>;
  }
}
