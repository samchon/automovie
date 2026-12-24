/** One card of a cut with everything that its vertices carry. */
export interface IHumanHairStrip {
  /** Stations from the root to the tip, `HUMAN_HAIR_STRIP_COLUMNS` vertices each. */
  readonly rows: number;

  /** Vertices row by row, three numbers each, figure metres. */
  readonly positions: Float64Array;

  /** Unit directions that the light falls on. */
  readonly normals: Float64Array;

  /** Places in the picture of the tiles, two numbers each. */
  readonly uvs: Float64Array;

  /** Shades, three factors each, over `HUMAN_HAIR_TILE_SHADE`. */
  readonly colors: Float64Array;
}
