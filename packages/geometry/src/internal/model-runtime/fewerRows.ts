import type { IBentPart } from "./IBentPart";

/** Leave out each row that lies on the line between the kept one before it and the next one. */
export function fewerRows(
  rows: readonly IBentPart.IRow[],
): readonly IBentPart.IRow[] {
  const kept: IBentPart.IRow[] = [];
  for (const [i, row] of rows.entries()) {
    const next: IBentPart.IRow | undefined = rows[i + 1];
    const last: IBentPart.IRow | undefined = kept.at(-1);
    if (
      last &&
      next &&
      Math.abs(
        last.follower +
          (next.follower - last.follower) * (row.leader - last.leader) / (next.leader - last.leader) -
          row.follower,
      ) <= 1e-9
    )
      continue;
    kept.push(row);
  }
  return kept;
}
