import type { IImprintColumn } from "./IImprintColumn";
import type { ImprintColumns } from "./ImprintColumns";

/** The columns of a ground, each made as it is first asked for. */
export function createImprintColumns(
  height: (x: number, z: number) => number,
  spacing: number,
): ImprintColumns {
  const rows: Map<number, Map<number, IImprintColumn>> = new Map();
  return (x: number, z: number): IImprintColumn => {
    let row: Map<number, IImprintColumn> | undefined = rows.get(x);
    if (row === undefined) {
      row = new Map();
      rows.set(x, row);
    }
    const known: IImprintColumn | undefined = row.get(z);
    if (known) return known;
    const ground: number = height(x * spacing, z * spacing);
    const column: IImprintColumn = {
      x,
      z,
      ground,
      height: ground,
      free: ground,
      history: [],
    };
    row.set(z, column);
    return column;
  };
}
