
/**
 * Authored bones, each the id of any joint, aligned with sweep spine points and
 * stations.
 */
export interface IAutoMovieSweepBinding {
  /** The bone of each spine control, in spine order. */
  points: string[];

  /**
   * One tuple per station in station order. A single bone follows one link, and
   * two bones blend their turns at a spherical midpoint.
   */
  stations: Array<
    [string] | [string, string]
  >;
}
