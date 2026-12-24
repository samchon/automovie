import type { IReadingEntry } from "./IReadingEntry";
import type { IReadingScope } from "./IReadingScope";

/**
 * The groups and cycles around a statement that a moment calls off.
 *
 * What takes no place among the resolved statements, such as the condition of a choice, is
 * called off by none.
 */
export function findCallers(
  { number, scope }: Pick<IReadingEntry, "number" | "scope">,
): readonly IReadingEntry[] {
  const callers: IReadingEntry[] = [];
  for (
    let at: IReadingScope | null = number < 0 ? null : scope;
    at !== null;
    at = at.parent
  ) {
    const { holder } = at;
    if (holder === null) break;
    const { node } = holder;
    if (
      node.type === "group" ? node.until !== undefined : node.type === "cycle" && node.until.type === "moment" && node.until.pass === "cut"
    )
      callers.push(holder);
  }
  return callers;
}
