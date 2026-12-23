import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";

/**
 * A fixed face or ball that a flying shaft can strike and stay in.
 *
 * @todo Waits for the engine to relate measured distances, angles, contacts and
 *   forces to bounds. Then that relation, a compiled shape or a pair of frames
 *   replaces this type.
 */
export type IAutoMovieMotionRigidTarget =
  | IAutoMovieMotionRigidTarget.IPlane
  | IAutoMovieMotionRigidTarget.ISphere;

/** The variants of {@link IAutoMovieMotionRigidTarget}. */
export namespace IAutoMovieMotionRigidTarget {
  /** A plane or a round face. */
  export interface IPlane {
    /** The variant's tag. */
    readonly type: "plane";

    /** Its name in cues. */
    readonly id: string;

    /** A point of the plane, or the face's centre, world metres. */
    readonly point: IAutoMovieVector3;

    /** Its outward normal, any nonzero length. Only this side is struck. */
    readonly normal: IAutoMovieVector3;

    /**
     * The face's radius, metres; unbounded when absent.
     *
     * @exclusiveMinimum 0
     */
    readonly radius?: number;
  }

  /** A ball. */
  export interface ISphere {
    /** The variant's tag. */
    readonly type: "sphere";

    /** Its name in cues. */
    readonly id: string;

    /** Its centre, world metres. */
    readonly center: IAutoMovieVector3;

    /**
     * Its radius, metres.
     *
     * @exclusiveMinimum 0
     */
    readonly radius: number;
  }
}
