import type { AutoMovieArchetype } from "../../../models/core/AutoMovieArchetype";
import { explainArchetypeRefusal } from "./explainArchetypeRefusal";
import { measureArchetypeBody } from "./measureArchetypeBody";

/**
 * Every kind a selecting family builds differently from that kind's own
 * family: for each kind and seed, the body the selector builds is compared
 * with the body the kind's own family builds from the same seed.
 *
 * @param kinds The selector's kinds.
 * @param choose The selector, building one kind from a seed.
 * @param own Each kind's own family, building that kind from a seed.
 * @param seeds The seeds both build from.
 */
export function inspectArchetypeKindSelection<K extends string>(
  kinds: readonly K[],
  choose: (
    kind: K,
    seed: number,
  ) => AutoMovieArchetype.IAdmission<AutoMovieArchetype>,
  own: Readonly<
    Record<K, (seed: number) => AutoMovieArchetype.IAdmission<AutoMovieArchetype>>
  >,
  seeds: readonly number[] = [1, 7],
): string[] {
  return kinds.flatMap((kind: K): string[] =>
    seeds.flatMap((seed: number): string[] => {
      const chosen: AutoMovieArchetype.IAdmission<AutoMovieArchetype> =
        choose(kind, seed);
      const expected: AutoMovieArchetype.IAdmission<AutoMovieArchetype> =
        own[kind](seed);
      if (!chosen.success)
        return [`${kind}@${seed} is refused: ${explainArchetypeRefusal(chosen)}`];
      if (!expected.success)
        return [
          `${kind}@${seed} is refused by its own family: ${explainArchetypeRefusal(expected)}`,
        ];
      return measureArchetypeBody(chosen.value) ===
        measureArchetypeBody(expected.value)
        ? []
        : [`${kind}@${seed} differs from its own family's body`];
    }),
  );
}
