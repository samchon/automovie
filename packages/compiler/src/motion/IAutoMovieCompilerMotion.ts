import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerResult,
  IAutoMovieCompilerSelection,
  IAutoMovieCompilerVerdict,
  IAutoMovieMotionDefinition,
  IAutoMovieMotionInterval,
  IAutoMovieMotionPerformance,
  IAutoMovieMotionPlan,
  IAutoMoviePerformanceReader,
  IAutoMovieProductionFrameRate,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** Kinematics independent of a scene, camera or edit. */
export interface IAutoMovieCompilerMotion {
  /** A supplied program is local to the call. A string resolves a submitted id. */
  program(
    program: string | IAutoMovieMotionDefinition | IAutoMovieCompilerSelection<"program">,
  ): IAutoMovieCompilerResult<IAutoMovieMotionPlan>;
  /** Film interval of one performer or the whole performance when omitted. */
  extent(
    performance: IAutoMoviePerformanceReader.ISource,
    performerId?: string,
  ): IAutoMovieCompilerResult<IAutoMovieMotionInterval>;
  /** Film seconds after resolving the requested action occurrence. */
  instant(
    performance: IAutoMoviePerformanceReader.ISource,
    cue: IAutoMovieMotionPerformance.ICue,
  ): IAutoMovieCompilerResult<number>;
  /** Prepare a full performance or selected tracks with their dependencies. */
  prepare(
    performance: IAutoMoviePerformanceReader.ISource,
    request?: IAutoMoviePerformanceReader.IRequest,
  ): IAutoMovieCompilerResult<IAutoMoviePerformanceReader>;
  /** Inspect all independent actions, including those after a dropped action. */
  diagnose(
    performance: IAutoMoviePerformanceReader.ISource,
  ): IAutoMovieCompilerResult<readonly IAutoMovieCompilerMotion.IOutcome[]>;
  /** Assess the entire performance. Passing samples alone cannot establish a proof. */
  audit(
    performance: IAutoMoviePerformanceReader.ISource,
    rate: IAutoMovieProductionFrameRate,
  ): IAutoMovieCompilerResult<readonly IAutoMovieCompilerMotion.ICheck[]>;
  /** Read only the selected tracks, their ancestors and interpolation support. */
  playbackWindow(window: IAutoMoviePerformanceReader.IWindow): IAutoMovieCompilerResult<IAutoMoviePerformanceReader>;
  /** Include corrected display geometry and its motion on the same interval. */
  shapeWindow(window: IAutoMoviePerformanceReader.IWindow): IAutoMovieCompilerResult<IAutoMoviePerformanceReader>;
  boundWindow(window: IAutoMoviePerformanceReader.IWindow): IAutoMovieCompilerResult<IAutoMoviePerformanceReader.IBound>;
  eventWindow(
    performance: IAutoMoviePerformanceReader.ISource,
    interval: IAutoMovieMotionInterval,
  ): IAutoMovieCompilerResult<readonly IAutoMoviePerformanceReader.IEvent[]>;
  inspect(
    performance: IAutoMoviePerformanceReader.ISource,
    request: IAutoMoviePerformanceReader.IInspection,
  ): IAutoMovieCompilerResult<IAutoMoviePerformanceReader.IAssessment>;
  /** Reuse preparation across rates and include the exact terminal pose. */
  record(
    performance: IAutoMoviePerformanceReader.ISource,
    rates: readonly IAutoMovieProductionFrameRate[],
    request?: IAutoMoviePerformanceReader.IRequest,
  ): IAutoMovieCompilerResult<IAutoMovieCompilerMotion.IRecording>;
  /** Check coverage, source and track order, then reconstruct held props. */
  replay(
    recording: IAutoMovieCompilerMotion.IRecording,
    tracks: readonly IAutoMovieCompilerMotion.ITrack[],
  ): IAutoMovieCompilerResult<IAutoMoviePerformanceReader>;
}

export declare namespace IAutoMovieCompilerMotion {
  /** A diagnostic row grants no playback or publication rights. */
  interface IOutcome {
    readonly performer: string;
    readonly action: string;
    /** A failed row has no played span. Dependent skips identify firstDroppedAction. */
    readonly outcome: IAutoMovieCompilerResult<IAutoMoviePerformanceReader.IAction>;
  }

  interface ICheck {
    readonly condition: string;
    readonly interval: IAutoMovieMotionInterval;
    readonly samples: readonly number[];
    readonly verdict: IAutoMovieCompilerVerdict;
    readonly findings: readonly IAutoMovieCompilerFinding[];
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
