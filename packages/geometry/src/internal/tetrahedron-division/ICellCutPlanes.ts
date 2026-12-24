/**
 * The flat surface of one step and its four bounds, as heights that are linear in the place. Four numbers each: the unit
 * normal, then the offset.
 */
export interface ICellCutPlanes {
  /** The surface. It is 0 along the edge at the end of the step. */
  readonly surface: Float64Array;

  /** Across it, 0 along the edge at the end of the step. */
  readonly end: Float64Array;

  /** Across it, 0 along the edge at the begin. Swept is what lies between both, on whichever side. */
  readonly begin: Float64Array;

  /** Across it, 0 along the way of each end of the edge, and above 0 on the side of the other end. */
  readonly sides: readonly [Float64Array, Float64Array];

  /**
   * The corner of the swept area that points inward, as the heights of its two bounds, or `null` where none does. There what lies
   * within one of both was swept. An end that goes far along the edge while it goes little across it makes one.
   */
  readonly inward: ICellCutPlanes.IInward | null;
}
export namespace ICellCutPlanes {
  /** Both bounds that meet at a corner that points inward. */
  export interface IInward {
    /** The edge at the end or at the begin of the step. */
    readonly edge: 1 | 2;

    /** The way of its first or of its second end. */
    readonly way: 3 | 4;
  }
}
