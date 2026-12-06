import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";

/**
 * Refuse a stance response.
 * @param archetype The refusing archetype's ID.
 * @param axis The refused parameter.
 * @param value Its refused value.
 * @param reason Why it is refused.
 * @returns Never.
 * @throws {AutoMovieArchetypeRefusal} Always, as an `AutoMovieArchetypeRefusal`.
 */
export function refuseEquineStanceArchetype(
  archetype: string,
  axis: string,
  value: unknown,
  reason: string,
): never {
  throw new AutoMovieArchetypeRefusal({
    kind: "parameter",
    archetype,
    axis,
    value,
    feasible: null,
    reason,
    fix: "Ask for the response at a halt, with positive entry and exit, not overlapping another, and within the rig's reach.",
  });
}
