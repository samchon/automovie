import type { IAutoMovieModelPublication } from "@automovie/interface";
import { archetypeFamilyCompiler as compiler } from "./archetypeFamilyCompiler";
import type { IArchetypeFamily } from "./IArchetypeFamily";
import { explainArchetypeRefusal } from "./explainArchetypeRefusal";
import { inspectArchetypeModel } from "./inspectArchetypeModel";
import { measureArchetypeBody } from "./measureArchetypeBody";

/** The seeds the family draws its unfixed dimensions from. */
const SEEDS: readonly number[] = [1, 2, 3];

/**
 * A family builds a sound model from no fixed dimension at each seed, and the
 * first seed built again gives the same body.
 *
 * @returns One line per finding; empty when the family holds.
 */
export function inspectArchetypeFamilyDefault(
  family: IArchetypeFamily,
): string[] {
  const findings: string[] = [];
  let first: IAutoMovieModelPublication | null = null;
  for (const seed of SEEDS) {
    const built = compiler.model.compile(family.create(undefined, seed));
    if (!built.success) {
      findings.push(
        `seed ${seed} is refused: ${explainArchetypeRefusal(built)}`,
      );
      continue;
    }
    first ??= built.value;
    findings.push(
      ...inspectArchetypeModel(compiler, built.value).map(
        (finding: string): string => `seed ${seed}: ${finding}`,
      ),
    );
  }
  if (first === null) return findings;
  const again = compiler.model.compile(family.create(undefined, SEEDS[0]));
  if (!again.success)
    return [
      ...findings,
      `seed ${SEEDS[0]} built again is refused: ${explainArchetypeRefusal(again)}`,
    ];
  return measureArchetypeBody(compiler, first) === measureArchetypeBody(compiler, again.value)
    ? findings
    : [...findings, "the same seed builds another body"];
}
