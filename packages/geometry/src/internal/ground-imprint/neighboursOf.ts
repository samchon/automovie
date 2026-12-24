import type { IImprintColumn } from "./IImprintColumn";
import type { ImprintColumns } from "./ImprintColumns";

/** The four columns beside one. */
export function neighboursOf(
  columns: ImprintColumns,
  { x, z }: IImprintColumn,
): IImprintColumn[] {
  return [
    columns(x - 1, z),
    columns(x + 1, z),
    columns(x, z - 1),
    columns(x, z + 1),
  ];
}
