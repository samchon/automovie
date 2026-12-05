/**
 * The stroke cycle at one instant.
 */
export interface IStroke {
  /**
   * The handle's progress: 0 at the catch, 1 at extraction, back to 0 over
   * recovery; its share of the handle's way from `stroke`, the oar's sweep
   * once the plan reads it on its shell.
   */
  drive: number;

  /**
   * The legs' and the seat's progress, the same way.
   */
  legs: number;

  /**
   * The trunk's swing, the same way.
   */
  trunk: number;

  /**
   * The arms' draw, the same way.
   */
  arms: number;

  /**
   * Blade lift out of the water over recovery, in [0, 1].
   */
  lift: number;
}
