import { archetypeFamilyCompiler } from "./archetypeFamilyCompiler";
import type { IArchetypeFamily } from "./IArchetypeFamily";
import { explainArchetypeFaults } from "./explainArchetypeFaults";
import { inspectArchetypeModel } from "./inspectArchetypeModel";

/**
 * A family builds a sound model from no fixed dimension at a seed.
 *
 * @returns One line per finding; empty when the family holds.
 */
export function inspectArchetypeFamilyDefault(
  family: IArchetypeFamily,
  seed: number,
): string[] {
  const built = archetypeFamilyCompiler.model.compile(family.create(undefined, seed));
  return built.success
    ? inspectArchetypeModel(archetypeFamilyCompiler, built.value).map(
        (finding: string): string => `seed ${seed}: ${finding}`,
      )
    : [`seed ${seed} is faulty: ${explainArchetypeFaults(built)}`];
}
