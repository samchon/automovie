import type { IAutoMovieFilmTime } from "./IAutoMovieFilmTime";

/** The `query: "film-time"` variant of `IAutoMovieGeometryQuery`. */
export interface IAutoMovieGeometryQueryFilmTime {
  /** Resolve one film-global frame through the canonical edit timeline. */
  query: "film-time";

  /** Exact global frame or frame-grid second. */
  at: IAutoMovieFilmTime;
}
