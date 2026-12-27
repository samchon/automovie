import type {
  IAutoMovieRigJointBall,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The coordinates of one joint as the closed formulas read them. */
export interface IClipMotion {
  /** Number of the link that it moves. */
  readonly link: number;

  /** The joint's frame in the parent link. */
  readonly frame: IAutoMovieRigidTransform;

  /** Whether the turns are the two swings and the twist of a ball, in this order. */
  readonly ball: boolean;

  /** The measured swing border and the twist samples of a ball joint. */
  readonly limits?: IAutoMovieRigJointBall;

  /**
   * The turning coordinates in their order. The axes of a ball are `side`, `axis` cross
   * `side` and `axis`.
   */
  readonly turns: readonly IClipMotion.ITurn[];

  /** The sliding coordinates in their order. */
  readonly slides: readonly IClipMotion.ISlide[];
}
export namespace IClipMotion {
  /** One turning coordinate. */
  export interface ITurn {
    /** Its number. */
    readonly coordinate: number;

    /** Unit axis in the joint's frame, before the turns that follow it. */
    readonly axis: IAutoMovieVector3;

    /**
     * Whether it keeps its value because three other axes already reach every attitude
     * that this joint can reach.
     */
    readonly spare: boolean;
  }

  /** One sliding coordinate. */
  export interface ISlide {
    /** Its number. */
    readonly coordinate: number;

    /** Unit direction in the joint's frame, before the turns that carry it. */
    readonly axis: IAutoMovieVector3;

    /** How many of the turning coordinates carry it. */
    readonly after: number;
  }
}
