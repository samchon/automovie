import type {
  IGridExtremeCellsResultItem,
} from "./IGridExtremeCellsResultItem";

/*
 * The hull corners of `count` slots laid row-major into `columns` columns.
 */
export function gridExtremeCells(
  count: number,
  columns: number,
): Array<IGridExtremeCellsResultItem> {
  const rows: number = Math.ceil(count / columns);
  const last: number = count - (rows - 1) * columns;
  if (rows === 1)
    return [
      { column: 0, row: 0 },
      { column: last - 1, row: 0 },
    ];
  return [
    { column: 0, row: 0 },
    { column: columns - 1, row: 0 },
    { column: 0, row: rows - 1 },
    { column: last - 1, row: rows - 1 },
    ...(last === columns ? [] : [{ column: columns - 1, row: rows - 2 }]),
  ];
}
