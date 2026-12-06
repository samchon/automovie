/**
 * A suckling foal's authored place.
 */
export interface IEquineFoalNurseShape {
  /**
   * Metres out from the mare's centre line.
   */
  out: number;

  /**
   * Degrees of its last turn in, from the mare's heading.
   */
  turn: number;

  /**
   * Metres of radius of its last turn in.
   */
  radius: number;

  /**
   * Its walking speed, metres per second.
   */
  speed: number;

  /**
   * Seconds it settles before reaching.
   */
  settle: number;

  /**
   * Seconds its reach eases in and out.
   */
  ease: number;
}
