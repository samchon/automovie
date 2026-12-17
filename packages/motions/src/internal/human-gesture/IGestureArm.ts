import type {
  IAutoMovieMotionHumanGesture,
  IAutoMovieMotionHumanHand,
} from "@automovie/interface";

/** Where a gesture holds a hand, how the hand is turned and how it strokes. */
export interface IGestureArm {
  /** Whether both hands move; the acting one alone when absent. */
  both?: true;

  /** The hand's shape. */
  shape: IAutoMovieMotionHumanHand.Shape;

  /** The hand's place from the performer's root; the scene's own when absent. */
  place?: IAutoMovieMotionHumanGesture.IPlace;

  /** Where the fingers point. */
  fingers: IAutoMovieMotionHumanHand.IExplicitComponents;

  /** Where the palm faces. */
  palm: IAutoMovieMotionHumanHand.IExplicitComponents;

  /** Where the elbow lies from the shoulder, in upper arms; free when absent. */
  elbow?: IAutoMovieMotionHumanHand.IExplicitComponents;

  /**
   * When the right palm lies on the left one: at each turn of the stroke or
   * throughout; never when absent.
   */
  meets?: "peak" | "always";

  /** How the hand moves from its place in the stroke; held still when absent. */
  stroke?: IGestureArm.IStroke;
}

/** The movements of a gesturing hand. */
export namespace IGestureArm {
  /** A movement about the hand's place. */
  export interface IStroke {
    /**
     * `swing` goes to both sides of the place, `pump` goes out and comes back,
     * and `push` goes out once and stays.
     */
    type: "swing" | "pump" | "push";

    /** The excursion in arm lengths, the upper arm and the forearm together. */
    by: IAutoMovieMotionHumanHand.IExplicitComponents;

    /** Whether the left hand goes the opposite way; the same way when absent. */
    opposed?: true;
  }
}
