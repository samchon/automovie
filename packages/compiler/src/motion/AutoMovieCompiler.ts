import type {
  IAutoMovieCompilerResult,
  IAutoMovieMotionDefinition,
  IAutoMovieMotionInterval,
  IAutoMovieMotionPerformance,
  IAutoMovieMotionPlan,
} from "@automovie/interface";

import { AutoMovieCompiler as EnvironmentCompiler } from "../environment";
import type { AutoMovieCompiler as HumanCompiler } from "../human";

/** Install kinematics independently of a scene, camera or edit. */
export declare class AutoMovieCompiler extends EnvironmentCompiler {
  readonly human: HumanCompiler.IQueries;
  readonly motion: AutoMovieCompiler.IQueries;
}

export declare namespace AutoMovieCompiler {
  interface IQueries {
    /** A supplied program is local to the call. A string resolves a submitted id. */
    program(program: string | IAutoMovieMotionDefinition): IAutoMovieCompilerResult<IAutoMovieMotionPlan>;
    /** Film interval of one performer or the whole performance when omitted. */
    extent(performanceId: string, performerId?: string): IAutoMovieCompilerResult<IAutoMovieMotionInterval>;
    /** Film seconds after resolving the requested action occurrence. */
    instant(performanceId: string, cue: IAutoMovieMotionPerformance.ICue): IAutoMovieCompilerResult<number>;
  }
}
