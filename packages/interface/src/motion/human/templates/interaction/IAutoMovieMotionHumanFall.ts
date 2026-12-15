import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionHumanEnvironmentRecovery } from "./IAutoMovieMotionHumanEnvironmentRecovery";

/** The parameter types of the Fall methods. */
export namespace IAutoMovieMotionHumanFall {
  /**
   * The parameters of `environmentalRecovery`: the law's own
   * `IAutoMovieMotionHumanEnvironmentRecovery.IParams`, unchanged.
   */
  export type IEnvironmentRecovery =
    IAutoMovieMotionHumanEnvironmentRecovery.IParams;

  /**
   * The values a goalkeeper's dive fixes: the side the body dives to. It is
   * spread into the dive law's parameters, which add the kind of fall.
   */
  export interface IDivePreset {
    /** The side the body dives to, the person's own left or right. */
    side: AutoMovieHumanSide;
  }
}
