/** One instant in seconds on the production clock. */
export interface IAutoMovieFilmTimeSeconds {
  /** Select a frame through the production clock's frames per second. */
  readonly type: "seconds";

  /** Seconds that must land on the production frame grid. */
  readonly seconds: number;

  /** A second selector supplies no independent frame index. */
  readonly frame?: never;
}
