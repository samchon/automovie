/** One exact zero-based frame index on the production clock. */
export interface IAutoMovieFilmTimeFrame {
  /** Select a production frame directly. */
  readonly type: "frame";

  /** Zero-based production frame. */
  readonly frame: number;

  /** A frame selector supplies no independent second value. */
  readonly seconds?: never;
}
