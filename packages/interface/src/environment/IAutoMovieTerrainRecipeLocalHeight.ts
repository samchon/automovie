/** A height given explicitly as a terrain-local offset. */
export interface IAutoMovieTerrainRecipeLocalHeight {
  /** Discriminant of the tagged terrain-local height. */
  type: "local";
  /** Vertical offset in metres from the terrain origin. */
  readonly height: number;
  /** Never present: a local height names no frame. */
  readonly anchor?: never;
}
