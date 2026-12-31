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
  const stated: unknown = choice && Object.hasOwn(row, choice.field) ? row[choice.field] : undefined;
  if (!choice || stated === null || typeof stated !== "object") return found;
  const tests: readonly unknown[] | undefined = Array.isArray(stated) ? stated : undefined;
  for (let index = 0; index < (tests?.length ?? 1); ++index) {
    if (tests && !Object.hasOwn(tests, index)) continue;
    const test: unknown = tests ? tests[index] : stated;
    if (test === null || typeof test !== "object") continue;
    const fields = test as Readonly<Record<string, unknown>>;
    if (!Object.prototype.propertyIsEnumerable.call(fields, choice.variable) ||
        !Object.prototype.propertyIsEnumerable.call(fields, choice.admits)) continue;
    const variable: unknown = fields[choice.variable];
    const admits: unknown = fields[choice.admits];
    if (typeof variable !== "string" || admits === undefined) continue;
    const before: ReadonlySet<unknown> | undefined = found.get(variable);
    const allowed = new Set<unknown>();
    // A missing slot admits nothing, including on the first test of a
    // variable. Iterating the array would also read inherited options.
    if (Array.isArray(admits)) {
      for (let i = 0; i < admits.length; ++i) {
        if (!Object.hasOwn(admits, i)) continue;
        const value: unknown = admits[i];
        if (!before || before.has(value)) allowed.add(value);
      }
    } else if (!before || before.has(admits)) allowed.add(admits);
    found.set(variable, allowed);
  }
  return found;
}
