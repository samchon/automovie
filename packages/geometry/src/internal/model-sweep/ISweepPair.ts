/** One solid of a moving part against one obstacle, by their places in the model and the request. */
export interface ISweepPair {
  readonly part: number;
  /** Null for all solids of a part whose shape changes on the way, since their number may change too. */
  readonly shape: number | null;
  readonly obstacle: number;
}
