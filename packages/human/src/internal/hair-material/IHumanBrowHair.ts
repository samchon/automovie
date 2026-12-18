/** One hair to draw on a brow strip. */
export interface IHumanBrowHair {
  /** Points from root to tip, pixels of the strip's canvas. */
  readonly points: readonly (readonly [x: number, y: number])[];

  /** Width at the root, pixels. */
  readonly width: number;

  /** Linear RGB. */
  readonly color: readonly [number, number, number];

  /**
   * Opacity along the hair's middle.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly opacity: number;
}
