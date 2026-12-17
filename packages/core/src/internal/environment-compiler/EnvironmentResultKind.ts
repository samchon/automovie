/**
 * What a step of the environment compiler yields.
 *
 * - `anchor`: the world frame of an entry or of one of its anchors, as an
 *   `IAutoMovieTransform`. Every anchor result is published.
 * - `footprint`: the world plan of an entry, as an `IEnvironmentFootprint`.
 * - `room`: the inner walls of a room at its anchor, as an `IEnvironmentRoom`.
 * - `form`: what an entry publishes, as an `IEnvironmentForm`.
 * - `own`: whatever several steps of one entry share.
 */
export type EnvironmentResultKind =
  | "anchor"
  | "footprint"
  | "room"
  | "form"
  | "own";
