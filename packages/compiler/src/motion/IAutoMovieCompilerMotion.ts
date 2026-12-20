import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerLocated,
  IAutoMovieCompilerResult,
  IAutoMovieCompilerSelection,
  IAutoMovieCompilerVerdict,
  IAutoMovieMotionError,
  IAutoMovieMotionDefinition,
  IAutoMovieMotionInterval,
  IAutoMovieMotionPerformance,
  IAutoMovieMotionPlan,
  IAutoMoviePerformanceReader,
  IAutoMovieProductionFrameRate,
  IAutoMovieResult,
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
  /** Resolve either an action occurrence or a track cue, including unreferenced tracks. */
  instant(
    performance: IAutoMoviePerformanceReader.ISource,
    cue: IAutoMovieMotionPerformance.ICue | IAutoMovieMotionPerformance.IBeat,
  ): IAutoMovieResult<number, IAutoMovieCompilerMotion.IFinding, null>;
  /** Prepare a full performance or selected tracks with their dependencies. */
  prepare(
    performance: IAutoMoviePerformanceReader.ISource,
    request?: IAutoMoviePerformanceReader.IRequest,
  ): IAutoMovieResult<IAutoMoviePerformanceReader, IAutoMovieCompilerMotion.IFinding, IAutoMoviePerformanceReader | null>;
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
  ): IAutoMovieResult<IAutoMovieCompilerMotion.IRecording, IAutoMovieCompilerMotion.IFinding, IAutoMovieCompilerMotion.IPreview | null>;
  /** Check coverage, source and track order, then reconstruct held props. */
  replay(
    recording: IAutoMovieCompilerMotion.IRecording,
    decoded: IAutoMovieCompilerMotion.IDecoded,
  ): IAutoMovieCompilerResult<IAutoMoviePerformanceReader>;
}

export declare namespace IAutoMovieCompilerMotion {
  /** Resolve the current caller chain on both native and structural failures. */
  type IFinding = IAutoMovieCompilerFinding | IPlacedError;

  type IPlacedError = IAutoMovieCompilerLocated<IAutoMovieMotionError>;

  /** A diagnostic row grants no playback or publication rights. */
  interface IOutcome {
    readonly performer: string;
    readonly action: string;
    /** Native findings preserve the action, occurrence, axis, value and feasible range. */
    readonly findings: readonly IPlacedError[];
    /** A failed row has no played span. Dependent skips identify firstDroppedAction. */
    readonly outcome: IAutoMovieCompilerResult<IAutoMoviePerformanceReader.IAction>;
  }

  interface ICheck {
    readonly condition: string;
    readonly interval: IAutoMovieMotionInterval;
    readonly samples: readonly number[];
    readonly verdict: IAutoMovieCompilerVerdict | { readonly type: "sampled" | "empty" };
    readonly evidence: readonly IAutoMoviePerformanceReader.IEvidence[];
    readonly findings: readonly IAutoMovieCompilerFinding[];
  }

  interface IPreview {
    readonly reader: IAutoMoviePerformanceReader;
    readonly schedules: readonly ISchedule[];
    readonly terminal: IAutoMoviePerformanceReader.ISample;
  }

  interface IRecording extends IPreview {
    /** Compiler-computed identity covering the source, bind, placement and schedules. */
    readonly source: string;
  }

  /** Match each rate, instant, link, attachment and particle before playback. */
  interface IDecoded {
    readonly source: string;
    readonly rate: IAutoMovieProductionFrameRate;
    readonly tracks: readonly ITrack[];
    readonly custody: readonly IAutoMoviePerformanceReader.ICustody[];
    /** Independently decoded meshes and spray. Check every scheduled frame and domain step. */
    readonly effects: readonly {
      readonly filmSecond: number;
      readonly samples: readonly IAutoMoviePerformanceReader.IEffect[];
    }[];
    readonly particles: readonly {
      readonly prop: string;
      readonly filmSecond: number;
      /** Packed world xyz metres in the source's physical vertex order. */
      readonly positions: readonly number[];
    }[];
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
