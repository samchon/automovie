/**
 * A configuration.
 */
export interface IHumanArmMotionBoundState {
  /**
   * The waypoint.
   */
  k: number;

  /**
   * Each arm's coordinates.
   */
  q: readonly (readonly number[])[];

  /**
   * Whether its reading would read the hold's task points.
   */
  tasks: boolean;
}
