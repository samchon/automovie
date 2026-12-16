import type {
  AutoMovieQuaternionTuple,
  AutoMovieVector3Tuple,
  IAutoMovieHumanPreparedSkinJaw,
} from "@automovie/interface";

/** A Human's jaw joint and the motions its ARKit jaw channels give it. */
export interface IHumanJawRig {
  /** The jaw joint, the mouth's centre of rotation, metres. */
  pivot: AutoMovieVector3Tuple;

  /** The lower central incisors' edge at rest, metres. */
  incisor: AutoMovieVector3Tuple;

  /** Registered condyle midpoint or transferred legacy facial joint, metres. */
  facialJaw: AutoMovieVector3Tuple;

  /**
   * Sagittal turn of the registered forward vector or transferred head, degrees.
   *
   * @minimum -180
   * @maximum 180
   */
  headTurn: number;

  /**
   * Lower incisal edge midpoint's perpendicular distance to the hinge axis, metres.
   *
   * @exclusiveMinimum 0
   */
  reach: number;

  /**
   * Maximum flexion in degrees under this jaw's calibration.
   *
   * @exclusiveMinimum 0
   * @exclusiveMaximum 180
   */
  flexionLimit: number;

  /** Registered frame and clinical measurement, absent on a legacy chord rig. */
  registration?: {
    axes: [AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple];
    metric: IAutoMovieHumanPreparedSkinJaw.IInterincisal;
  };

  /** Each channel's motion at weight 1. */
  channels: IHumanJawRig.IChannel[];
}
export namespace IHumanJawRig {
  /** One ARKit jaw channel's motion at weight 1. */
  export interface IChannel extends IMotion {
    /** The ARKit channel. */
    channel: "jawOpen" | "jawLeft" | "jawRight" | "jawForward";
  }

  /**
   * The jaw's motion under one morph target at weight 1: an ARKit jaw
   * channel's, or a viseme's (`viseme_<name>`).
   */
  export interface IMotion {
    /** The target's name. */
    channel: string;

    /** The jaw's flexion, degrees. */
    flexion: number;

    /** The jaw's abduction, degrees. */
    abduction: number;

    /** The jaw's twist, degrees. */
    twist: number;

    /** The jaw's turn, the AutoMovie frame's quaternion. */
    rotation: AutoMovieQuaternionTuple;

    /**
     * Translation after rotation about the pivot, in the figure frame, metres.
     */
    residual: AutoMovieVector3Tuple;

    /** The incisors' edge's shift, metres. */
    incisorShift: AutoMovieVector3Tuple;
  }
}
