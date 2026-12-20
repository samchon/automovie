import type {
  IAutoMovieCompilerResult,
  IAutoMovieMotionDefinition,
  IAutoMovieMotionInterval,
  IAutoMovieMotionPerformance,
  IAutoMovieMotionPlan,
  IAutoMoviePerformanceReader,
  IAutoMovieProductionFrameRate,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieCompilerEnvironment } from "../environment";
import type { AutoMovieCompilerHuman } from "../human";

/** Install kinematics independently of a scene, camera or edit. */
export declare class AutoMovieCompilerMotion extends AutoMovieCompilerEnvironment {
  readonly human: AutoMovieCompilerHuman.IQueries;
  readonly motion: AutoMovieCompilerMotion.IQueries;
}

export declare namespace AutoMovieCompilerMotion {
  interface IQueries {
    /** A supplied program is local to the call. A string resolves a submitted id. */
    program(program: string | IAutoMovieMotionDefinition): IAutoMovieCompilerResult<IAutoMovieMotionPlan>;
    /** Film interval of one performer or the whole performance when omitted. */
    extent(performanceId: string, performerId?: string): IAutoMovieCompilerResult<IAutoMovieMotionInterval>;
    /** Film seconds after resolving the requested action occurrence. */
    instant(performanceId: string, cue: IAutoMovieMotionPerformance.ICue): IAutoMovieCompilerResult<number>;
    /** Prepare a full performance or selected tracks with their dependencies. */
    prepare(
      performance: string | IAutoMovieMotionPerformance,
      request?: IAutoMoviePerformanceReader.IRequest,
    ): IAutoMovieCompilerResult<IAutoMoviePerformanceReader>;
    /** Read only the selected tracks, their ancestors and interpolation support. */
    playbackWindow(window: IAutoMoviePerformanceReader.IWindow): IAutoMovieCompilerResult<IAutoMoviePerformanceReader>;
    /** Include corrected display geometry and its motion on the same interval. */
    shapeWindow(window: IAutoMoviePerformanceReader.IWindow): IAutoMovieCompilerResult<IAutoMoviePerformanceReader>;
    boundWindow(window: IAutoMoviePerformanceReader.IWindow): IAutoMovieCompilerResult<IAutoMoviePerformanceReader.IBound>;
    eventWindow(
      performance: string,
      interval: IAutoMovieMotionInterval,
    ): IAutoMovieCompilerResult<readonly IAutoMoviePerformanceReader.IEvent[]>;
    inspect(
      performance: string,
      request: IAutoMoviePerformanceReader.IInspection,
    ): IAutoMovieCompilerResult<IAutoMoviePerformanceReader.IAssessment>;
    /** Reuse preparation across rates and include the exact terminal pose. */
    record(
      performance: string,
      rates: readonly IAutoMovieProductionFrameRate[],
      request?: IAutoMoviePerformanceReader.IRequest,
    ): IAutoMovieCompilerResult<IRecording>;
    /** Check coverage, source and track order, then reconstruct held props. */
    replay(recording: IRecording, tracks: readonly ITrack[]): IAutoMovieCompilerResult<IAutoMoviePerformanceReader>;
  }

  interface IRecording {
    readonly reader: IAutoMoviePerformanceReader;
    readonly schedules: readonly ISchedule[];
    readonly terminal: IAutoMoviePerformanceReader.ISample;
    /** An incomplete preview cannot be admitted as a take. */
    readonly complete: boolean;
  }

  interface ISchedule {
    readonly rate: IAutoMovieProductionFrameRate;
    readonly filmSeconds: readonly number[];
  }

  interface ITrack {
    readonly performer: string;
    readonly joint: string;
    readonly filmSeconds: readonly number[];
    /** Child to parent in metres. The root is relative to world. */
    readonly frames: readonly IAutoMovieRigidTransform[];
  }
}
