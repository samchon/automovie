/** Solid counter base with a recessed front. */
export interface ITableBase {
  readonly type: "base";
  /** Stable part name within the table producer. */
  readonly part: string;
  /** Clearance in metres on the positive Z side.
   * @exclusiveMinimum 0
   */
  readonly overhang: number;
}
