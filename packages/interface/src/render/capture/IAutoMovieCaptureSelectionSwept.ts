/** One unit of a sweep, alone or with the neighbours it touches. */
export interface IAutoMovieCaptureSelectionSwept {
  /** One swept unit alone, or with the neighbours within the sweep's margin. */
  kind: "alone" | "neighbours";
  /** Identity path of the swept unit. */
  unit: string;
  /**
   * Path patterns of what the cell draws: the unit, and its neighbours for
   * `neighbours`.
   */
  parts: string[];
}
