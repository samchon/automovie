/** The `kind: "actor"` variant of `IAutoMovieGeometrySelector`. */
export interface IAutoMovieGeometrySelectorActor {
  /** Named actor root or bone. */
  kind: "actor";

  /** Actor id. */
  actor: string;

  /** Existing bone id; omission selects the sampled actor root. */
  bone?: string;
}
