/**
 * Action shares marking the reach, closed contact and withdrawal.
 */
export interface IWindow {
  /**
   * When the hand begins to travel.
   */
  reach: number;
  /**
   * When the palm first bears on the partner.
   */
  take: number;
  /**
   * When the palm lets go.
   */
  release: number;
  /**
   * When the hand returns to the support pose.
   */
  rest: number;
}
