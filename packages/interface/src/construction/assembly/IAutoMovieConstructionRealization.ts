/** The drawn skin of a construction, as data. */
export namespace IAutoMovieConstructionRealization {
  /**
   * Tessellated skin arrays with metre positions and owner-local chart
   * coordinates.
   */
  export interface IMesh {
    /** Flat `[x, y, z, ...]` vertex positions, metres. */
    positions: number[];

    /**
     * Flat triangle indices, three per triangle, counter-clockwise seen from
     * outside the solid.
     */
    indices: number[];

    /**
     * Flat `[owner, a, b]` per vertex: the index into `owners` of the face that
     * evaluates it and its chart point there, millimetres of station and
     * radians of phase on a lofted face.
     */
    coordinates: number[];

    /** The faces' surface names by owner index. */
    owners: string[];
  }
}
