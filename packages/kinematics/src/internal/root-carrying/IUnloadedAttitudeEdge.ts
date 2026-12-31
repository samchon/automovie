/** Where contacts that bear nothing yet or no more border a free flight. */
export interface IUnloadedAttitudeEdge {
  readonly second: number;

  /** `-1` where a flight begins behind the contacts, `1` where one ends before them. */
  readonly sign: 1 | -1;

  /**
   * Positive definite inertia `xx, yy, zz, yz, zx, xy` in the axes of the root, kg m².
   * `null` where the flight has none to turn by, so it turns evenly.
   */
  readonly inertia: Float64Array | null;
}
