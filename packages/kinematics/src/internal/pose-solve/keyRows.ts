import type { IPoseRow } from "./IPoseRow";

/** Name each row of a state, so that it is found again in the next one. */
export function keyRows(
  rows: readonly (readonly IPoseRow[])[],
): readonly string[] {
  const seen: Map<string, number> = new Map();
  return rows.flatMap((own: readonly IPoseRow[], rank: number) =>
    own.map(({ statement, pair, part, limit }: IPoseRow): string => {
      const name: string = [rank, statement, pair, part, limit?.body, limit?.part, limit?.field].join(
        "/",
      );
      const count: number = seen.get(name) ?? 0;
      seen.set(name, count + 1);
      return `${name}/${count}`;
    }),
  );
}
