/** The `query: "effect"` variant of `IAutoMovieGeometryQuery`. */
export interface IAutoMovieGeometryQueryEffect {
  /** Bounded deterministic effect activity and visibility-risk query. */
  query: "effect";

  /** Existing world effect-zone id. */
  zone: string;

  /** Participating compiled shot id. */
  shot: string;

  /** Shot-local sample time. */
  time: number;

  /** Optional compiled scene-node ids tested against the zone. */
  subjects?: string[];
}
