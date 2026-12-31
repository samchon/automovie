import type { AutoMoviePhysicsFlightTiming } from "@automovie/physics";

import type { IFlightInput } from "./IFlightInput";
import type { IKeptFinding } from "./IKeptFinding";

/** A flight that was timed, with everything on which its time depends. */
export interface IKeptFlight {
  /** What was asked. */
  readonly input: IFlightInput<Omit<AutoMoviePhysicsFlightTiming.IProps, "outside">>;

  /** Its time. */
  readonly time: AutoMoviePhysicsFlightTiming.ITime;

  /** What was found while its influences were prepared. */
  readonly prepared: readonly IKeptFinding[];

  /** What was found while it was flown, in order. */
  readonly flown: readonly IKeptFinding[];
}
