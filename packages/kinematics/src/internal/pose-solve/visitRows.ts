import type { IPoseRow } from "./IPoseRow";
import type { IPoseState } from "./IPoseState";
import { keyRows } from "./keyRows";

/** Go through all rows of a pose, each with the name that finds it again in another pose. */
export function visitRows(
  { rows }: Pick<IPoseState, "rows">,
  visit: (row: IPoseRow, key: string, rank: number) => void,
): void {
  const keys: readonly string[] = keyRows(rows);
  let index: number = 0;
  for (const [rank, own] of rows.entries())
    for (const row of own) visit(row, keys[index++]!, rank);
}
