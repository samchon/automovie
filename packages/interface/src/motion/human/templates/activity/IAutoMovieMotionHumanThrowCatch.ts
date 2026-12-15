import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionHumanCatchObject } from "../interaction/IAutoMovieMotionHumanCatchObject";
import type { IAutoMovieMotionHumanThrowObjectForm } from "./IAutoMovieMotionHumanThrowObjectForm";

/** The parameter types of the ThrowCatch methods. */
export namespace IAutoMovieMotionHumanThrowCatch {
  /**
   * A throw preset that fixes the throw's style: the pitch, the underarm pitch,
   * the softball windmill, the cricket bowl, the bowling delivery, the push
   * pass, the rugby pass and the two gridiron throws. Spread into
   * `throwObject`'s parameters with the target; the style fixes the release
   * angle and the windup (`IAutoMovieMotionHumanThrowObjectForm.Style`).
   */
  export interface IStylePreset {
    /** The throw's style. */
    style: IAutoMovieMotionHumanThrowObjectForm.Style;
  }

  /**
   * A catch preset that fixes how many hands take the object: the glove catch
   * and the two-hand catch. Spread into `catchObject`'s parameters with the
   * anchor of the throw caught.
   */
  export interface IHandsPreset {
    /** How many hands take the object. */
    hands: IAutoMovieMotionHumanCatchObject.Hands;
  }

  /**
   * A kick preset that fixes the kicking foot: the right-foot and left-foot
   * kicks. Spread into `kickBall`'s parameters with the ball.
   */
  export interface IFootPreset {
    /** The kicking foot. */
    foot: AutoMovieHumanSide;
  }
}
