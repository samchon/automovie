import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";

/** Set the held prop's origin on a world mark. */
export interface IAutoMovieMotionHumanSceneMarkDeposit {
  /** Discriminator. */
  type: "mark";

  /** The prop origin's mark, world metres. */
  to: IAutoMovieVector3;
}
