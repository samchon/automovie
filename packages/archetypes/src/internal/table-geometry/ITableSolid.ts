import type { ITableBase } from "./ITableBase";
import type { ITableLeg } from "./ITableLeg";
import type { ITablePedestal } from "./ITablePedestal";
import type { ITableSlab } from "./ITableSlab";

/** Ordered structural declarations. Numeric positions are evaluated on demand. */
export type ITableSolid = ITableSlab | ITableLeg | ITablePedestal | ITableBase;
