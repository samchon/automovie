/**
 * Speed of a loose part as a whole, metres per second: the root mean square over its points.
 *
 * @param velocities x, y and z of the velocity of each point.
 */
export function looseSpeed(velocities: Float32Array): number {
  return velocities.length === 0 ? 0 : Math.sqrt(
    velocities.reduce((sum: number, value: number): number => sum + value * value, 0) /
      (velocities.length / 3),
  );
}
