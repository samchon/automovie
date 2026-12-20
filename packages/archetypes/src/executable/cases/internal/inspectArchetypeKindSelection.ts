import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import { archetypeFamilyCompiler as compiler } from "./archetypeFamilyCompiler";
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
  ) => IAutoMovieModelDeclaration,
  own: Readonly<
    Record<K, (seed: number) => IAutoMovieModelDeclaration>
  >,
  seeds: readonly number[] = [1, 7],
): string[] {
  return kinds.flatMap((kind: K): string[] =>
    seeds.flatMap((seed: number): string[] => {
      const chosen = compiler.model.compile(choose(kind, seed));
      const expected = compiler.model.compile(own[kind](seed));
      if (!chosen.success)
        return [`${kind}@${seed} is refused: ${explainArchetypeRefusal(chosen)}`];
      if (!expected.success)
        return [
          `${kind}@${seed} is refused by its own family: ${explainArchetypeRefusal(expected)}`,
        ];
      return measureArchetypeBody(compiler, chosen.value) ===
        measureArchetypeBody(compiler, expected.value)
        ? []
        : [`${kind}@${seed} differs from its own family's body`];
    }),
  );
}
