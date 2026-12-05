import { AutoMovieEngineGravity } from "@automovie/engine";

/**
 * Whether a rider held still on a support accelerating horizontally tips over
 * the base's edge: the centre of pressure's shift `h |a| / g` past the base's
 * half-length along the acceleration.
 * Parameter acceleration: The support's horizontal acceleration, m/s².
 * Parameter height: The rider's centre-of-mass height, metres.
 * Parameter half: The base's half-length along the acceleration, metres.
 * Parameter gravity: Gravitational acceleration, m/s²; standard when absent.
 * Returns: Whether the rider must step, grab or fall.
 */
export function tips(
  acceleration: number,
  height: number,
  half: number,
  gravity: number = AutoMovieEngineGravity.STANDARD,
): boolean {
  return (height * Math.abs(acceleration)) / gravity > half;
}
