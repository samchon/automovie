import type { IAutoMovieTransform } from "@automovie/interface";
import { AutoMovieArchetypeRefusal } from "../../../core/AutoMovieArchetypeRefusal";
import { AutoMovieArchetypeEscalator } from "../../../architecture/AutoMovieArchetypeEscalator";

export function climbEscalatorArchetype(
  ride: AutoMovieArchetypeEscalator.IRideResult,
  heading: AutoMovieArchetypeEscalator.RideDirection,
  against?: boolean,
): (t: number) => IAutoMovieTransform {
  if (heading !== ride.direction && against !== true)
    throw new AutoMovieArchetypeRefusal({
      kind: "parameter",
      archetype: "escalator",
      axis: "climb.heading",
      value: heading,
      feasible: { kind: "alternatives", values: [ride.direction] },
      reason: `the escalator runs ${ride.direction}`,
      fix: "climb with the steps, or state that the climb is against them",
    });
  return ride.flight;
}
