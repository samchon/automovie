import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";

/**
 * Turn a pose solver's geometric failure at one sample into the ride's typed
 * refusal, naming the film second.
 *
 * The pose solver reports an unreachable foothold or an empty body-height
 * interval as a RangeError. A ride sampled by a consumer must instead refuse as
 * the ride contract states, with the trajectory second at fault, so a timed route
 * or authored trajectory can be corrected there.
 * Parameter archetype: The archetype name.
 * Parameter seconds: The film second sampled.
 * Parameter error: The solver's error.
 * Returns: The typed refusal for a RangeError.
 * Any other error, unchanged.
 */
export function refuseQuadrupedReach(
  archetype: string,
  seconds: number,
  error: unknown,
): AutoMovieArchetypeRefusal {
  if (!(error instanceof RangeError)) throw error;
  return new AutoMovieArchetypeRefusal({
    kind: "parameter",
    archetype,
    axis: "trajectory",
    value: seconds,
    feasible: null,
    reason: `at ${seconds} s the limbs cannot reach the trajectory's footholds: ${error.message}`,
    fix: "Widen the bend, lower the speed there or move the foothold within reach.",
  });
}
