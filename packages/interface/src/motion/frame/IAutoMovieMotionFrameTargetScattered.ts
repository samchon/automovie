import type { IAutoMovieMotionHumanVariation } from "../human/authoring/IAutoMovieMotionHumanVariation";
import type { IAutoMovieMotionFrameTarget } from "./IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionFrameTargetScatteredAimed } from "./IAutoMovieMotionFrameTargetScatteredAimed";

/**
 * A frame beside another target by a seeded offset, as one performance of an
 * aimed movement lands apart from the next.
 *
 * The offset lies in the target's tangent plane, and the frame keeps the
 * target's turn. It is drawn once for each occurrence and key and never leaves
 * its bound.
 *
 * @todo Waits for the engine to aim at a site on any link or at a point of any
 *   surface. Then that frame replaces this target.
 */
export interface IAutoMovieMotionFrameTargetScattered {
  /** The variant. */
  type: "scattered";

  /** The target aimed at. */
  of: IAutoMovieMotionFrameTarget;

  /** How far the offset spreads. */
  scatter: IAutoMovieMotionFrameTargetScattered.IScatter;
}

/** The spreads of a scattered frame. */
export namespace IAutoMovieMotionFrameTargetScattered {
  /**
   * A spread by its deviation, by a strike on a body region, or by the endpoint
   * error of an aimed limb.
   */
  export type IScatter =
    | IDeviation
    | IRegion
    | IAutoMovieMotionFrameTargetScatteredAimed;

  /** An offset of a stated deviation within a stated bound. */
  export interface IDeviation extends IAutoMovieMotionHumanVariation.IOffset {
    /** The variant's tag. */
    type: "deviation";
  }

  /** A strike's offset within the region it lands on. */
  export interface IRegion extends IAutoMovieMotionHumanVariation.IStrikeDraw {
    /** The variant's tag. */
    type: "region";
  }
}
