import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedClearance,
} from "@automovie/interface";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";

/** Two links that came too near each other, with what is asked of them from then on. */
export interface IKeptGap extends Pick<
  IAutoMovieResolvedClearance,
  "a" | "b" | "statement"
> {
  /** Seconds in which one of them may leave its way. */
  readonly interval: IAutoMovieMotionInterval;

  /** Metres that are asked for. They grow where a way that was found still came too near. */
  readonly gap: number;

  /** How often the pair was found too near in this time. */
  readonly found: number;

  /** Number of the body that leaves its way, or -1 when both do. */
  readonly yields: number;

  /** The look at the corrected movement that first found the pair, where the look before the corrections did not. */
  readonly seen?: Pick<AutoMovieKinematicsClearanceMeasuring.ILast, "pieces" | "measured">;
}
