import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";

/**
 * The refusal of a canine attention layer's animal or cue.
 */
export function refuseCanineAttentionArchetype(
  dog: AutoMovieArchetype<string, string>,
  axis: string,
  value: string | number,
  fix: string,
): AutoMovieArchetypeRefusal {
  return new AutoMovieArchetypeRefusal({
    kind: "parameter",
    archetype: dog.archetype,
    axis,
    value,
    feasible: null,
    reason: `canine attention cannot use this ${axis}`,
    fix,
  });
}
