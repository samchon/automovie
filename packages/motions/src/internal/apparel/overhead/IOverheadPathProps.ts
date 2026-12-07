
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * What the path is prepared from.
 */
export interface IOverheadPathProps {
  /**
   * The loop's back point (`wear`) in its own frame, metres.
   */
  wear: IAutoMovieVector3;

  /**
   * The loop's front (`front`) in its own frame, metres.
   */
  front: IAutoMovieVector3;

  /**
   * The loop's centre, the middle of its `opening`, in its own frame, metres.
   */
  centre: IAutoMovieVector3;

  /**
   * Half the opening's clear breadth, metres.
   */
  halfBreadth: number;

  /**
   * The partner's body.
   */
  body: IAutoMovieMotionHumanBody;

  /**
   * The partner's displayed bones where the path is read.
   */
  bones: IAutoMovieResolvedBones;

  /**
   * How far off the chest the hands holding the loop's front must stay,
   * metres: the gripping hand's depth below its handle and the audit's skin.
   */
  clearance: number;
}
