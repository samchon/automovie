/** One solid of a moving part against one obstacle, by their places in the model and the request. */
export interface ISweepPair {
  readonly part: number;
  readonly shape: number;
  readonly obstacle: number;
}
