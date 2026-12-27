import type { IRowChoice } from "./IRowChoice";

/**
 * Read when a row stands: for each variable the values that all of its tests admit. An
 * empty set never holds. Without a condition the answer is empty, and the row always stands.
 */
export function choiceOf(
  choice: IRowChoice | undefined,
  row: Readonly<Record<string, unknown>>,
): ReadonlyMap<string, ReadonlySet<unknown>> {
  const found: Map<string, ReadonlySet<unknown>> = new Map();
  const stated: unknown = choice && row[choice.field];
  if (!choice || stated === null || typeof stated !== "object") return found;
  const tests: readonly unknown[] = Array.isArray(stated) ? stated : [stated];
  for (const test of tests) {
    if (test === null || typeof test !== "object") continue;
    const {
      [choice.variable]: variable,
      [choice.admits]: admits,
    }: Readonly<Record<string, unknown>> = { ...test };
    if (typeof variable !== "string" || admits === undefined) continue;
    const values: readonly unknown[] = Array.isArray(admits)
      ? admits
      : [admits];
    const before: ReadonlySet<unknown> | undefined = found.get(variable);
    found.set(
      variable,
      new Set(before ? values.filter((value) => before.has(value)) : values),
    );
  }
  return found;
}
