/**
 * The root's offset from its trajectory placement and the trunk's pitch at one
 * second.
 */
export interface IEquinePitchTilt {
  /** Height offset, metres. */
  y: number;
  /** Fore-aft offset, metres. */
  z: number;
  /** Pitch, radians, positive nose-up. */
  pitch: number;
}
