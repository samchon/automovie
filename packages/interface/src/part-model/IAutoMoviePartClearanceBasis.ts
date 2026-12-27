/** Shared interval and geometry provenance carried by every moving-clearance verdict. */
export interface IAutoMoviePartClearanceBasis {
  /** Checked half-open time interval `[from, to)` in seconds on the playback clock. */
  readonly interval: readonly [number, number];

  /** Geometry source evaluated by the verdict: displayed meshes, physical proxies, or both. */
  readonly shape: "displayed" | "proxy" | "mixed";
}
