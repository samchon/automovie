/**
 * A place in the pelvis's floor frame, from the floor point under the middle
 * of the hip joints: to the body's left, up and ahead, thigh lengths.
 */
export interface IFloorSeatPlace {
  /**
   * To the body's left; negative to its right.
   */
  left: number;

  /**
   * Above the floor.
   */
  up: number;

  /**
   * Ahead of the hip joints.
   */
  ahead: number;
}
