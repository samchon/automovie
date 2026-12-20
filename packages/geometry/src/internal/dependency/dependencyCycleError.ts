import type { IAutoMovieDependencyError } from "@automovie/interface";

/**
 * Extract one closed path inside a strongly connected component.
 *
 * Every member has a prerequisite inside the component unless it is a
 * singleton with no self-edge. Following the first such operand repeats a
 * slot. Drop the prefix leading into the cycle.
 */
export function dependencyCycleError(
  inputs: readonly (readonly number[])[],
  labels: ReadonlyMap<number, number>,
  start: number,
): IAutoMovieDependencyError | undefined {
  const path: number[] = [];
  const seen: Map<number, number> = new Map();
  let owner: number = start;
  for (;;) {
    seen.set(owner, path.length);
    path.push(owner);
    const row: readonly number[] = inputs[owner]!;
    const key: string | undefined = Object.keys(row).find(
      (entry: string): boolean => labels.get(row[Number(entry)]!) === start,
    );
    if (key === undefined) return undefined;
    const index: number = Number(key);
    const next: number = row[index]!;
    const first: number | undefined = seen.get(next);
    if (first !== undefined) {
      path.push(next);
      return {
        domain: "constraint",
        kind: "type",
        severity: "error",
        cause: "cycle",
        path: `$input.prerequisites[${owner}][${index}]`,
        value: next,
        expected: "acyclic result dependencies",
        reason: `Slot ${owner} requires slot ${next}, which depends on it.`,
        fix: "Remove the circular reference or solve the coupled results together.",
        witness: path.slice(first),
      };
    }
    owner = next;
  }
}
