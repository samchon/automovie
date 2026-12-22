/** Where a constrained descent begins. None of its arrays is changed. */
export interface IConstrainedStart {
  readonly point: Float64Array;
  /**
   * What an earlier descent found for each group, in the order of the groups.
   * Null for a group that no earlier descent held.
   */
  readonly held?: readonly (IConstrainedStart.IHeld | null)[];
}

/** Companion types of {@link IConstrainedStart}. */
export namespace IConstrainedStart {
  export interface IHeld {
    /** The force of each row. */
    readonly forces: Float64Array;
    /** What a unit of violation costs. */
    readonly penalty: number;
  }
}
