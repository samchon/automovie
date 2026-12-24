import type { IAutoMovieHumanAppearance } from "@automovie/interface";

import type { IHumanLashOutcome } from "../../../internal/eyelashes/IHumanLashOutcome";
import type { IHumanLashProfile } from "../../../internal/eyelashes/IHumanLashProfile";
import type { IHumanLashSet } from "../../../internal/eyelashes/IHumanLashSet";
import type { IHumanLashShafts } from "../../../internal/eyelashes/IHumanLashShafts";

/** Lashes drawn on one live capture instance. */
export interface IHumanLashMount {
  /** Preparation counts of the bound lash reader. */
  readonly profile: IHumanLashProfile;

  /**
   * Current skin positions, three per body vertex, metres in the body's
   * frame. Only the active sets' vertices are refreshed by `update`.
   */
  readonly positions: Float64Array;

  /**
   * Show the authored pair in one representation. Geometry is rebuilt only
   * when a side's length or the representation changes.
   *
   * @param seed Appearance seed that draws the white share of a mixture on
   *   cards. Zero by default.
   * @returns The reader's outcome; failed sides draw nothing.
   */
  apply(
    pair: IAutoMovieHumanAppearance["lashPair"] | undefined,
    representation: "card" | "ribbon" | "tube",
    seed?: number,
  ): IHumanLashOutcome;

  /** Pose the drawn lashes on the drawn skin as it stands. */
  update(): void;

  /** A drawn side, or undefined when the side draws nothing. */
  read(side: "left" | "right"): IHumanLashMount.IDrawn | undefined;

  /** Remove the lashes and release their buffers and materials. */
  dispose(): void;
}
export namespace IHumanLashMount {
  /** One drawn side. */
  export interface IDrawn {
    /** The side's lashes. */
    set: IHumanLashSet;

    /** The shafts of the last `update`. */
    shafts: IHumanLashShafts;
  }
}
