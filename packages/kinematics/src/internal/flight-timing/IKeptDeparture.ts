import type { AutoMoviePhysicsFlight } from "@automovie/physics";

import type { IFlightInput } from "./IFlightInput";
import type { IKeptFinding } from "./IKeptFinding";

/** A departure that was flown under influences, with everything on which it depends. */
export interface IKeptDeparture {
  /** What was asked. */
  readonly input: IFlightInput<Omit<AutoMoviePhysicsFlight.IProps, "outside">>;

  /** With what it leaves, or `null` when no flight was found. */
  readonly start: AutoMoviePhysicsFlight.IFlight["start"] | null;

  /** What was found while its influences were prepared. */
  readonly prepared: readonly IKeptFinding[];

  /** What was found while it was flown, in order. */
  readonly flown: readonly IKeptFinding[];
}
