import type { ITableDraw } from "./ITableDraw";
import type { ITableSolid } from "./ITableSolid";
import { TABLE_SOLIDS } from "./TABLE_SOLIDS";
import { tableSolidArm } from "./tableSolidArm";

/** Select one structural arm before evaluating support dimensions. */
export function tableSolidSources(
  kind: ITableDraw["kind"],
): readonly ITableSolid[] {
  return TABLE_SOLIDS[tableSolidArm(kind)];
}
