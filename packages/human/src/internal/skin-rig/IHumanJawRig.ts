import type {
  AutoMovieQuaternionTuple,
  AutoMovieVector3Tuple,
  IAutoMovieHumanPreparedSkinJaw,
} from "@automovie/interface";

/** A Human's jaw joint and the motions its ARKit jaw channels give it. */
export interface IHumanJawRig {
  /** The jaw bone's name in the skeleton. */
  bone: string;

  /** The jaw joint, the centre about which the jaw opens, metres. */
  pivot: AutoMovieVector3Tuple;

  /**
   * Turn of the joint at the widest opening, degrees.
   *
   * @exclusiveMinimum 0
   * @maximum 90
   */
  flexionLimit: number;

  /** What the jaw reaches in millimetres, as the prepared skin states it. */
  metric: IAutoMovieHumanPreparedSkinJaw;

  /** Each channel's motion at weight 1. */
  channels: IHumanJawRig.IChannel[];
}
export namespace IHumanJawRig {
  /** One ARKit jaw channel's motion at weight 1. */
  export interface IChannel extends IMotion {
    /** The ARKit channel. */
    channel: "jawOpen" | "jawLeft" | "jawRight" | "jawForward";
  }

  /** The jaw's motion under one channel at weight 1. */
  export interface IMotion {
    /** The channel's name. */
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
