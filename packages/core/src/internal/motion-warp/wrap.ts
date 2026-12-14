/**
 * An angle wrapped into (-180, 180] degrees.
 */
export function wrap(degrees: number): number {
  const turned: number = ((((degrees + 180) % 360) + 360) % 360) - 180;
  return turned === -180 ? 180 : turned;
}
