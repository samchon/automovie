import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCrossingVault,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { prepareCrossingVault } from "../internal/terrain/prepareCrossingVault";

/** Prepare body motion across a named fixture. */
export namespace AutoMovieMotionHumanCrossing {
  /** The complete grounded step vault, ready to place on an action clock. */
  export interface IPreparedVault {
    /** The crossing's length in action seconds. */
    end: number;

    /** The posture, plants and crossing cues over that interval. */
    base: IAutoMovieMotionHumanPreparedPart;
  }

  /**
   * Fit the grounded step vault over a fixed, level top.
   *
   * The selected palm plants before the opposite foot bears on the top. The
   * free foot passes between the supports, then both feet plant beyond the
   * fixture. The standing exit leaves only the feet planted. The existing
   * planner checks the displayed body against the fixture's stationary shapes.
   * This is the supported step vault taught in London Parkour's Step Vault 02.
   *
   * @param context The planted entry, raised top and optional bearing hand.
   * @returns The fitted base and its duration.
   * @throws {AutoMovieMotionHumanRefusal} For an unavailable, sloped or
   *   unreachable top, a missed bearing contact or an obstructed crossing.
   */
  export function prepareVault(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCrossingVault>,
  ): IPreparedVault {
    return prepareCrossingVault(context);
  }
}
