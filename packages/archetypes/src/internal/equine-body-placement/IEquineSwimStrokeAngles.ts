/**
 * One end's angles at one phase, degrees, named as in IEnd.
 */
export interface IEquineSwimStrokeAngles {
  /**
   * Upper bone slope from straight down toward the front.
   */
  swing: number;

  /**
   * Elbow dorsal or stifle caudal included angle.
   */
  upper: number;

  /**
   * Carpus palmar or tarsus dorsal included angle.
   */
  middle: number;

  /**
   * Fore or hind fetlock palmar/plantar included angle.
   */
  lower: number;
}
