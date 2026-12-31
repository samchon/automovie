import { labelDenseDependencyCycles } from "./labelDenseDependencyCycles";

/**
 * Label each slot with the least slot of its strongly connected component. Every
 * required slot must lie below the number of rows.
 */
export function coupleDependencies(
  prerequisites: readonly (readonly number[])[],
): readonly number[] {
  const consumers: number[][] = prerequisites.map((): number[] => []);
  for (const [slot, row] of prerequisites.entries())
    for (const required of row) consumers[required]!.push(slot);
  return labelDenseDependencyCycles(prerequisites, consumers);
}
