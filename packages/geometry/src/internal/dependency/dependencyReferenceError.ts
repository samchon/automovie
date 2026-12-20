import type { IAutoMovieDependencyError } from "@automovie/interface";

/** Identify the bad operand in its row or query before following any edge. */
export function dependencyReferenceError(
  path: string,
  slot: number | undefined,
  count: number,
  owner?: number,
  lastPath?: string,
): IAutoMovieDependencyError {
  const witness: number[] = owner === undefined ? [] : [owner];
  if (slot !== undefined) witness.push(slot);
  return {
    domain: "constraint",
    kind: "type",
    severity: "error",
    cause: "reference",
    path,
    value: slot,
    expected: slot === undefined
      ? "an own data entry at every index"
      : count === 0
        ? "no references"
        : `an integer slot in [0, ${count})`,
    reason: slot === undefined
      ? lastPath === undefined
        ? "The entry is absent or supplied by a live accessor."
        : `Entries from ${path} through ${lastPath} are missing.`
      : `The graph of ${count} results has no slot ${slot}.`,
    fix: slot === undefined
      ? "Supply every row and every referenced slot without holes."
      : "Declare the result and use its row index in this graph.",
    witness,
  };
}
