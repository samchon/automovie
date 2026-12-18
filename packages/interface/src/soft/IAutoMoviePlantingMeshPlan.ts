/** What one level of detail draws of a plant, counted before it is built. */
export interface IAutoMoviePlantingMeshPlan {
  /** Counts of the wood's mesh. */
  wood: IAutoMoviePlantingMeshPlan.ICount;

  /** Counts of the leaves' mesh. */
  leaves: IAutoMoviePlantingMeshPlan.ICount;

  /** Ids of the branches drawn, in the plant's order. */
  branchIds: string[];

  /** Ids of the leaves drawn, in the plant's order. */
  leafIds: string[];

  /** Factor on the length and width of every kept leaf; 1 without any. */
  leafGrowth: number;

  /**
   * Summed area of the drawn leaves over that of all the leaves: 1 while
   * growth makes up for the ones dropped, less once it is at its limit.
   */
  leafCover: number;
}

/** Parts of the plan. */
export namespace IAutoMoviePlantingMeshPlan {
  /** Size of one mesh. */
  export interface ICount {
    /** Vertices. */
    vertices: number;

    /** Triangles. */
    triangles: number;
  }
}
