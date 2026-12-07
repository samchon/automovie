import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";

/**
 * Produce the assembly refusal with its offending option.
 */
export function refuseCostumeArmour(
  axis: string,
  value: unknown,
  fix: string,
): AutoMovieArchetypeRefusal {
  return new AutoMovieArchetypeRefusal({
    kind: "parameter",
    archetype: "costumeArmour",
    axis,
    value,
    feasible: null,
    reason: "the selected costume pieces cannot be assembled for this wearer",
    fix,
  });
}
