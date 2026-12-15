/**
 * Each surface's unlit base colour, factor times base-colour texture, encoded
 * to sRGB once, on black.
 */
export interface IAutoMovieControlRecordAlbedoBaseColour {
  /** The pass. */
  pass: "albedo";

  /** Unlit base colour. */
  kind: "base-colour";
}
