import type { IAutoMovieVector3 } from "@automovie/interface";

/** A volume of tetrahedra that an edge cuts within one step. */
export interface IDivideCells {
  /** Four point numbers for each cell. */
  readonly cells: Uint32Array;

  /** Places of the points in the rest shape, three numbers each, metres. */
  readonly rest: Float64Array;

  /** Their places in the world at the begin of the step. Each goes straight from there to `after`. */
  readonly before: Float64Array;

  /** Their places in the world at the end of the step. */
  readonly after: Float64Array;

  /** Both ends of the edge in the world at the begin and at the end of the step, straight between. */
  readonly edge: {
    readonly from: readonly [IAutoMovieVector3, IAutoMovieVector3];
    readonly to: readonly [IAutoMovieVector3, IAutoMovieVector3];
  };

  /** Faces between two cells that earlier steps have cut and that still hold together, three point numbers each. */
  readonly faces: Uint32Array;

  /** Where earlier cuts end inside the matter, as the last step gave it: two point numbers for each side. */
  readonly front: Uint32Array;
}
export namespace IDivideCells {
  /** The same volume with the cut laid into it as faces. No point is doubled, and nothing is parted yet. */
  export interface IDivided {
    /**
     * The points that each new one comes from, four numbers each, in the numbers of the given points. The new
     * points follow the given ones. A place that is not needed repeats the first with the weight 0.
     */
    readonly origins: Uint32Array;

    /** The weights of those points. Their sum is 1. */
    readonly weights: Float64Array;

    /** Four point numbers for each cell. */
    readonly cells: Uint32Array;

    /** The given cell of which each cell is a part. Together its parts have its volume. */
    readonly parents: Uint32Array;

    /** The faces between two cells that this step has cut, three point numbers each. */
    readonly cut: Uint32Array;

    /** The given faces, divided where a new point lies on them. */
    readonly faces: Uint32Array;

    /**
     * The sides at which all cuts together end inside the matter, two point numbers each. The matter around them
     * holds together.
     */
    readonly front: Uint32Array;

    /** The least height of the cells that this step has made, in the rest shape, metres, or `null` where it has made none. */
    readonly height: number | null;

    /**
     * Metres by which the cut may lie beside the surface that the edge sweeps. Within one step the cut
     * is flat, and joins the last front where that one lies. The new front lies on the edge itself.
     */
    readonly spread: number;
  }
}
