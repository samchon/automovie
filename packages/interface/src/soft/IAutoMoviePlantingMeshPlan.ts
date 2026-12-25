/** What one level of detail draws of a plant, counted before it is built. */
export interface IAutoMoviePlantingMeshPlan {
  /** The wood, whose id is `wood`, then every organ in the recipe's order. */
  parts: IAutoMoviePlantingMeshPlan.IPart[];
}

/** Parts of the plan. */
export namespace IAutoMoviePlantingMeshPlan {
  /** One mesh of the plant. */
  export interface IPart {
    /** `wood`, or the id of an organ. */
    id: string;

    /** Vertices. */
    vertices: number;

    /** Triangles. */
    triangles: number;

    /** Ids of the branches or organ places drawn, in the plant's order. */
    drawn: string[];

    /** Factor on the size of every kept organ; 1 without any, and for wood. */
    growth: number;

    /**
     * Summed area of the drawn organs over that of all of the kind: 1 while
     * growth makes up for the ones dropped, less once it is at its limit, and 1
     * for wood.
     */
    cover: number;
  }
}
