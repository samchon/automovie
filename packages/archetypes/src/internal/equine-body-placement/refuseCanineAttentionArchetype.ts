import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { IAutoMovieArchetypeError } from "@automovie/interface";
import { createArchetypeError } from "../seeded-parameters/createArchetypeError";

/**
 * The refusal of a canine attention layer's animal or cue.
 */
export function refuseCanineAttentionArchetype(
  dog: AutoMovieArchetype<string, string>,
  axis: string,
  value: string | number,
  fix: string,
): IAutoMovieArchetypeError {
  return createArchetypeError({
    kind: "parameter",
    archetype: dog.archetype,
    axis,
    value,
    feasible: null,
    reason: `canine attention cannot use this ${axis}`,
    fix,
  });
}
