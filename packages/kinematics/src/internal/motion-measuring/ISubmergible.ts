/** What a volume below a plane is read from. */
export interface ISubmergible {
  /** Greatest distance of one of its points from its own origin, metres. */
  readonly arm: number;

  /**
   * The least and the greatest volume below height 0.
   *
   * @param height Height of its origin.
   * @param x Height that one metre along its own `+X` adds, then the same for `+Y` and `+Z`.
   */
  readonly below: (
    height: number,
    x: number,
    y: number,
    z: number,
  ) => readonly [number, number];
}
