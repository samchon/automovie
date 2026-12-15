import type { IAutoMovieMotionHumanWalkParams } from "../templates/locomotion/IAutoMovieMotionHumanWalkParams";

/** A walk carrying a glance. */
export interface IAutoMovieMotionHumanSceneWalkTravel {
  /** Discriminator. */
  kind: "walk";

  /** The walk. */
  params: IAutoMovieMotionHumanWalkParams;
}
