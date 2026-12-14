/**
 * The mid joint's side circle: offset length at 0 degrees, metres; the side
 * dot's amplitude; its phase, degrees.
 */
export interface ICircle {
  /**
   * The mid joint's offset across the axis at swivel 0, metres.
   */
  off: number;

  /**
   * The amplitude of the side dot over the swivel.
   */
  reach: number;

  /**
   * The swivel at which the side dot is greatest, degrees.
   */
  phase: number;
}
