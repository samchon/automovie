import type { IAutoMovieTransform } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { rideEscalator } from "./rideEscalator";

import { AutoMovieArchetypeEscalator } from "../../architecture/AutoMovieArchetypeEscalator";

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
