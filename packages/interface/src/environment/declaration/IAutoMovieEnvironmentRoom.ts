import type { IAutoMovieEnvironmentOutline } from "./IAutoMovieEnvironmentOutline";

/** A room of a storey. */
export interface IAutoMovieEnvironmentRoom {
  /** Id, unique among the storey's rooms and openings. */
  id: string;

  /**
   * The centre lines of its walls on the building's plan. The free floor ends
   * half a wall inside them.
   */
  outline: IAutoMovieEnvironmentOutline | IAutoMovieEnvironmentRoom.IEdges;
}

export namespace IAutoMovieEnvironmentRoom {
  /** A closed ring following edges declared once on the containing level. */
  export interface IEdges {
    readonly type: "edges";
    /** Consecutive ends must meet, including the last and first. */
    readonly edges: readonly {
      /** Literal key in the level's edges. */
      readonly edge: string;
      /** Follow the edge from its end to its start. Defaults to false. */
      readonly reverse?: boolean;
    }[];
  }
}
