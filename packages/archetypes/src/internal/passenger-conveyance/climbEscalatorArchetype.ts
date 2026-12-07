import type { IAutoMovieTransform } from "@automovie/interface";

import type { AutoMovieArchetypeEscalator } from "../../architecture/AutoMovieArchetypeEscalator";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";

/**
 * The moving flight a climb in `heading` reads, refused against the running
 * direction unless the author asks for it.
 */
export function climbEscalatorArchetype(
  ride: Pick<AutoMovieArchetypeEscalator.IRideResult, "direction" | "flight">,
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
