/**
 * A discrete axis: the values the law admits, the first its preferred one,
 * tried in their order with the same admission as a range and no bisection
 * between them (a die pinched across one of its face pairs, the thumb on
 * either side).
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieHumanLimbGoalAxisValues {
  /**
   * The values, in the axis's unit, at least one: the first preferred.
   *
   * @minItems 1
   */
  values: readonly number[];

  /** The axis's unit, for a reader. */
  unit: string;
}
