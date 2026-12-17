/** Vertical cylindrical support in a signed corner. */
export interface ITableLeg {
  readonly type: "leg";
  /** Stable part name within the table producer. */
  readonly part: string;
  readonly x: -1 | 1;
  readonly z: -1 | 1;
}
