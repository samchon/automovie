import type { IAutoMovieTransform } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { rideEscalator } from "./rideEscalator";

import { AutoMovieArchetypeEscalator } from "../../architecture/AutoMovieArchetypeEscalator";

/**
 * An escalator running at its rated speed in one direction, read on the ride's
 * clock: second 0 is when each named station holds its tread.
 */
export function rideEscalatorArchetype(
  escalator: AutoMovieArchetype<
    AutoMovieArchetypeEscalator.Affordance,
    AutoMovieArchetypeEscalator.Dimension
  >,
  placement: IAutoMovieTransform,
  direction: AutoMovieArchetypeEscalator.RideDirection,
): AutoMovieArchetypeEscalator.IRideResult {
  return rideEscalator(
    escalator,
    placement,
    direction,
    AutoMovieArchetypeEscalator.profile,
    AutoMovieArchetypeEscalator.station,
  );
}
