import type {
  IAutoMovieCompilerReader,
  IAutoMovieConstraintError,
  IAutoMovieGarmentHistory,
  IAutoMovieGarmentTopology,
  IAutoMovieJointAxes,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieRestFrame,
  IAutoMovieResult,
  IAutoMovieSkeleton,
  IAutoMovieSkeletonTopology,
  IAutoMovieTransform,
} from "..";
import type { IAutoMovieCompilerMotionAudit } from "./IAutoMovieCompilerMotionAudit";
import type { IAutoMovieCompilerMotionPhysics } from "./IAutoMovieCompilerMotionPhysics";
import type { IAutoMovieCompilerMotionQuery } from "./IAutoMovieCompilerMotionQuery";

/**
 * What a picture needs beside the played motion of a staging: rigs, water, effects, cloth and
 * measurements of what is displayed.
 */
export interface IAutoMovieCompilerMotion {
  /** Read what a rig shows in a pose. */
  readonly query: IAutoMovieCompilerMotionQuery;

  /** Measure what is displayed. */
  readonly audit: IAutoMovieCompilerMotionAudit;

  /** Water, effects and recorded cloth at a time of their own clock. */
  readonly physics: IAutoMovieCompilerMotionPhysics;
}

export declare namespace IAutoMovieCompilerMotion {
  /** Recorded particle positions with independent drawing vertices at chart seams. */
  export interface IGarment extends Pick<
    IAutoMovieGarmentHistory,
    "subject" | "item" | "cut" | "material"
  > {
    readonly topology: IAutoMovieGarmentTopology;
    /** Nonempty and strictly increasing in film time. Interpolate positions linearly. */
    readonly samples: readonly IAutoMovieCompilerMotion.IGarmentSample[];
  }

  /** One recorded state, with support effective from this sample. */
  export interface IGarmentSample {
    /** Film seconds. */
    readonly time: number;
    readonly support: string;
    /** One finite world XYZ triple in metres per physical particle in topology order. */
    readonly positions: readonly number[];
  }

  /** An observation on an effect's cue clock. */
  export interface IEffectTime {
    /** Requested seconds, including instants outside the active window. */
    readonly time: number;
    /**
     * View distance in metres. Omit for full detail.
     *
     * @minimum 0
     */
    readonly cameraDistance?: number;
  }

  /** Fixed inputs for applying successive sparse poses to one skeleton. */
  export interface IRig {
    readonly skeleton: IAutoMovieSkeleton;
    /** Per-bone rotation axes for the supplied rig. */
    readonly jointAxes?: Partial<Record<string, IAutoMovieJointAxes>>;
    /** Clinical neutral relative to rig rest. Omit for rig-space angles. */
    readonly restFrames?: Partial<Record<string, IAutoMovieRestFrame>>;
  }

  /** One independent read. Unspecified bones start at the bound rest pose. */
  export interface IRigPose {
    readonly pose: IAutoMoviePose;
  }

  /** The applied pose, with every helper that follows it, and its matching geometry. */
  export interface IRigSample {
    readonly pose: IAutoMoviePose;
    /** Parent-first, in the reader's reachable bone order. */
    readonly bones: readonly IAutoMovieResolvedBone[];
    /** Helper-local frames in skeleton helper order after driver evaluation. */
    readonly helpers: readonly IAutoMovieTransform[];
  }

  /** Retain the topology across reads. */
  export interface IRigReader extends IAutoMovieCompilerReader<
    IAutoMovieCompilerMotion.IRigPose,
    IAutoMovieResult<IAutoMovieCompilerMotion.IRigSample, IAutoMovieConstraintError, null>
  > {
    /** A detached view of the hierarchy used for this binding. */
    readonly topology: IAutoMovieSkeletonTopology;
  }

}
