import type { AutoMovieCoreGroundImprint } from "@automovie/core";
import type {
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionImprint,
} from "@automovie/interface";

/** What `prepareHumanImprint` reads. */
export interface IHumanImprint {
  /**
   * The placed performance's display reader, prepared with `contacts` for
   * every pressing person, so each window's displayed contact is read.
   */
  readonly reader: IAutoMovieMotionHumanPerformance.IDisplayReader;

  /** The performance's original ground. */
  readonly ground: AutoMovieCoreGroundImprint.IProps["ground"];

  /** How the ground yields. */
  readonly material: AutoMovieCoreGroundImprint.IMaterial;

  /** The pressing windows, in strictly increasing `contact` order. */
  readonly contacts: readonly IAutoMovieMotionImprint.ISupport[];
}
