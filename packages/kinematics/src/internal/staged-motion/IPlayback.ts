import type { IAutoMovieStagedMotion } from "@automovie/interface";

import type { ISection } from "./ISection";
import type { ITimeGroup } from "./ITimeGroup";

/** A motion in the order in which it is read. Nothing in it changes between two readings. */
export interface IPlayback {
  /** The motion. */
  readonly motion: IAutoMovieStagedMotion;

  /** Which bodies the answer holds, by the number of the body. */
  readonly asked: readonly boolean[];

  /** The moving curves of the computed bodies. */
  readonly groups: readonly ITimeGroup[];

  /** Every value as it stands before a curve writes over it. */
  readonly still: Float64Array;

  /** Where the first component of each curve lies in the values, -1 for one that no computed body uses. */
  readonly curves: Int32Array;

  /** Where the value of each coordinate lies in the values, for each computed body. */
  readonly coordinates: readonly (Int32Array | null)[];

  /** The second at which each section begins, rising. */
  readonly begins: Float64Array;

  /** The sections. */
  readonly sections: readonly ISection[];
}
