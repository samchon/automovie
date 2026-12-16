/** Upright pedestal under one signed end of the slab. */
export interface ITablePedestal {
  readonly type: "pedestal";
  /** Stable part name within the table producer. */
  readonly part: string;
  readonly x: -1 | 1;
}
