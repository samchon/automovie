import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanPlacedAction,
} from "@automovie/interface";

/** A struck region of the performer and the action that strikes it. */
export interface IHumanStruck {
  /** The performer's struck region. */
  region: AutoMovieHumanoidRegion;

  /** The action that strikes it. */
  placed: IAutoMovieMotionHumanPlacedAction;
}
