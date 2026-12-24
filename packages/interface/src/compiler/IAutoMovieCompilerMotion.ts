import type {
  AutoMovieFacialControlChannel,
  IAutoMovieCompilerReader,
  IAutoMovieConstraintError,
  IAutoMovieExpression,
  IAutoMovieExpressionJoint,
  IAutoMovieGarmentHistory,
  IAutoMovieGarmentTopology,
  IAutoMovieHumanVisemeWeights,
  IAutoMovieJointAxes,
  IAutoMovieLookAt,
  IAutoMovieMotionSample,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieRestFrame,
  IAutoMovieResult,
  IAutoMovieSkeleton,
  IAutoMovieSkeletonTopology,
  IAutoMovieTransform,
  IAutoMovieVisemeJoint,
} from "..";
import type { IAutoMovieCompilerMotionAudit } from "./IAutoMovieCompilerMotionAudit";
import type { IAutoMovieCompilerMotionAuthor } from "./IAutoMovieCompilerMotionAuthor";
import type { IAutoMovieCompilerMotionPhysics } from "./IAutoMovieCompilerMotionPhysics";
import type { IAutoMovieCompilerMotionQuery } from "./IAutoMovieCompilerMotionQuery";

/**
 * What a picture needs beside the played motion of a staging: faces, rigs, water, effects, cloth
 * and measurements of what is displayed.
 */
export interface IAutoMovieCompilerMotion {
  /** Turn an expression and speech into the weights of a face. */
  readonly author: IAutoMovieCompilerMotionAuthor;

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
    /**
     * Apply declared limits after expression and gaze when requested. A joint
     * that states no range stays free, and the rig is prepared with one warning
     * that names all such.
     */
    readonly clampToRom?: boolean;
    readonly expressionJoints?: readonly IAutoMovieExpressionJoint[];
    readonly visemeJoints?: readonly IAutoMovieVisemeJoint[];
    readonly lookAt?: IAutoMovieLookAt;
    /** Route speech through the model's dedicated viseme targets. */
    readonly visemeTargets?: boolean;
    /**
     * The channels past ARKit's 52 that this face has shapes of its own for.
     * Absent: none. A channel without a shape plays on its neighbours, as
     * `AutoMovieFacialControlChannel` states for each.
     */
    readonly facialChannels?: readonly AutoMovieFacialControlChannel[];
  }

  /** Expand a preset and channel overrides, then apply the requested speech routing. */
  export interface IExpression extends Pick<
    IAutoMovieCompilerMotion.IRig,
    "expressionJoints" | "visemeJoints" | "visemeTargets" | "facialChannels"
  > {
    /** Null leaves the expression neutral before speech. */
    readonly expression: IAutoMovieExpression | null;
    readonly visemes?: IAutoMovieHumanVisemeWeights;

    /** How far the jaw opens in the visemes, against conversation level. Absent: 1. */
    readonly voiceEffort?: number;
  }

  /** One independent read. Unspecified bones start at the bound rest pose. */
  export interface IRigPose {
    readonly pose: IAutoMoviePose;
    readonly expression?: IAutoMovieExpression | null;
    readonly visemes?: IAutoMovieHumanVisemeWeights;

    /** How far the jaw opens in the visemes, against conversation level. Absent: 1. */
    readonly voiceEffort?: number;
  }

  /** The applied pose and its matching geometry and facial outputs. */
  export interface IRigSample extends IAutoMovieMotionSample {
    /** Parent-first, in the reader's reachable bone order. */
    readonly bones: readonly IAutoMovieResolvedBone[];
    /** Helper-local frames in skeleton helper order after driver evaluation. */
    readonly helpers: readonly IAutoMovieTransform[];
    /** Final expression and speech weights by display channel. */
    readonly weights: ReadonlyMap<string, number>;
    /** The expression's channels that this face can show in no way. */
    readonly unmapped: readonly AutoMovieFacialControlChannel[];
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
