/** One reusable spring stance on the clock starting at touchdown. */
export interface IVerticalHopStance {
  /** Relative second at takeoff. */
  end: number;

  /** Maximum shortening from rest length in metres. */
  compression: number;

  /** Spring shortening at an interior second of the placed stance. */
  compressionAt(sinceTouchdown: number, untilTakeoff: number): number;

  /** World Y velocity at an interior second of the placed stance. */
  velocityAt(sinceTouchdown: number, untilTakeoff: number): number;
}
