import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";

/** Report a towing refusal with the coupling id and corrective guidance. */
export function refuseTowingArchetypeTowing(
  archetype: string,
  coupling: string,
  axis: string,
  reason: string,
): never {
  throw new AutoMovieArchetypeRefusal({
    kind: "parameter",
    archetype,
    axis,
    value: coupling,
    feasible: null,
    reason,
    fix: "Supply compatible producer towing geometry and a reachable hitch without lifting its grounded supports.",
  });
}
