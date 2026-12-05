import type { PlanePoint } from "./PlanePoint";

/**
 * One body part turning on a circle in the swing's plane.
 */
export interface ITurningPart {
  /**
   * Mass, kilograms.
   */
  mass: number;

  /**
   * The centre it turns about.
   */
  centre: PlanePoint;

  /**
   * Its centre of mass's distance from that centre, metres.
   */
  radius: number;

  /**
   * Start and end angles from forward toward up, radians.
   */
  from: number;

  /**
   * End angle, radians.
   */
  to: number;
}
