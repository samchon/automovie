interface IDisplayGroup<Row> {
  readonly rows: Row[];
  readonly positions: number[];
}

/** Group fixed request positions by their key while retaining first-use order. */
export function groupDisplayRows<Row>(
  rows: readonly Row[],
  key: (row: Row) => string,
): IDisplayGroup<Row>[] {
  const ranked = rows.map((row, position) => ({
    row,
    position,
    key: key(row),
  }));
  ranked.sort((a, b): number => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
  const groups: IDisplayGroup<Row>[] = [];
  let preceding: string | undefined;
  for (const { row, position, key: current } of ranked) {
    if (current !== preceding) groups.push({ rows: [], positions: [] });
    const group: IDisplayGroup<Row> = groups.at(-1)!;
    group.rows.push(row);
    group.positions.push(position);
    preceding = current;
  }
  return groups.sort((a, b): number => a.positions[0]! - b.positions[0]!);
}
