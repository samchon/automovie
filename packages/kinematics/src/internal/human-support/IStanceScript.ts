import type { AutoMovieHumanLimb } from "@automovie/interface";

import type { IPostureKey } from "./IPostureKey";
import type { ISelfHold } from "./ISelfHold";
import type { ISupportWindows } from "./ISupportWindows";

/** What an action declares of a supported body, in the one form that the stance law reads. */
export interface IStanceScript {
  windows: ISupportWindows;

  /** The declared postures, ordered by time. */
  keys: readonly IPostureKey[];

  self?: readonly ISelfHold[];

  /** Whether every posture is a rest and the way between two is the smoothest. */
  minimumJerk?: boolean;

  /** Whether the body may lose its balance where a posture does not say. */
  free?: boolean;

  /** Limbs that another part of the action moves while they do not bear. */
  driven?: ReadonlySet<AutoMovieHumanLimb>;
}
