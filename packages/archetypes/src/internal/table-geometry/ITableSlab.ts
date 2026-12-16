/** Horizontal slab with an analytic upper face. */
export interface ITableSlab {
  readonly type: "slab";
  /** Stable part name within the table producer. */
  readonly part: string;
  /** Positive thickness in metres below the upper face.
   * @exclusiveMinimum 0
   */
  readonly thickness: number;
}
