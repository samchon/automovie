/**
 * The grapple law's grip window as shares of the scene.
 */
export interface IWindow {
  /**
   * When the hands leave the clay.
   */
  reach: number;

  /**
   * The tachiai: when the hands meet the partner.
   */
  take: number;

  /**
   * When the hands let go.
   */
  release: number;

  /**
   * When the hands are back at the sides.
   */
  rest: number;
}
