import type { IPackedHumanDisplayPersonDemand } from "./IPackedHumanDisplayPersonDemand";

/** A packed display-row preparation request on a fixed frame schedule. */
export interface IPackedHumanDisplayDemand {
  /** The performers and emitted bone orders, in caller order. */
  readonly people: readonly IPackedHumanDisplayPersonDemand[];

  /** Frame rate in frames per second. */
  readonly rate: number;

  /** Film second of frame 0. */
  readonly start: number;

  /** Count of frames to prepare. */
  readonly frames: number;

  /** Exact final film second when the last interval is shorter than `1 / rate`. */
  readonly duration?: number;

  /** Sub-frame sample offsets in frame units; `[0]` when absent. */
  readonly offsets?: readonly number[];

  /** Numeric storage precision; `"float64"` when absent. */
  readonly precision?: "float64" | "float32";
}
