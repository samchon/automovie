/** The `kind: "scatter"` variant of `IAutoMovieFormationLayout`. */
export interface IAutoMovieFormationLayoutScatter {
  /** Seeded scatter layout. */
  kind: "scatter";

  /** Finite scatter radius in meters, strictly above zero. */
  radius: number;

  /** Integer layout-specific seed from zero through `MAX_SAFE_INTEGER`. */
  seed: number;
}
