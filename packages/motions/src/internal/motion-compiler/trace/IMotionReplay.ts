import type {
  IAutoMovieMotionBinding,
  IAutoMovieMotionHumanInput,
} from "@automovie/interface";

/** A data-only bind fixture and its ordered observations. Live handles require a host fixture. */
export interface IMotionReplay {
  readonly bindings: readonly Extract<IAutoMovieMotionBinding, {
    type: "seconds" | "scalar" | "selector" | "placement" | "flightLaunch" | "flightPlane" | "flightBounce";
  }>[];
  /** Append plain human arguments in order. The host supplies fresh contexts by binding name. */
  readonly humans?: readonly Pick<IAutoMovieMotionHumanInput, "name" | "binding">[];
  readonly times: readonly number[];
  readonly subscribed: boolean;
  readonly events: readonly string[];
  readonly refusals: readonly string[];
  readonly slots: readonly string[];
  /** Human intervals use action-local seconds. Flight impacts use film seconds. */
  readonly contacts: readonly string[];
}
