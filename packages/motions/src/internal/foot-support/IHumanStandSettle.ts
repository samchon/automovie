import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStand,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanStandFeet } from "./IHumanStandFeet";

/**
 * A quiet stance settled from an entry, as data.
 */
export interface IHumanStandSettle {
  /**
   * The feet from the entry to flat.
   */
  feet: IHumanStandFeet;

  /**
   * The entry root, world metres.
   */
  from: IAutoMovieVector3;

  /**
   * The settled root, world metres.
   */
  middle: IAutoMovieVector3;

  /**
   * The ankles' mean displacement at the entry, world metres.
   */
  initial: IAutoMovieVector3;

  /**
   * The upright column and the arms hanging clear of the settled thighs.
   */
  joints: IAutoMovieMotionHumanPosture["joints"];

  /**
   * The sway's RMS, metres.
   */
  sway: number;

  /**
   * What each foot stands on.
   */
  supports: Record<
    AutoMovieHumanSide,
    IAutoMovieMotionHumanContactWindow.ISupport
  >;

  /**
   * The prop stood on, if any.
   */
  on: IAutoMovieMotionHumanStand.IParams["on"];
}
