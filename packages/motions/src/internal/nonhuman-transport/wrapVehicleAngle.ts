/** An angle wrapped into (−180, 180]. */
export function wrapVehicleAngle(degrees: number): number {
  const turned: number = (((degrees % 360) + 540) % 360) - 180;
  return turned === -180 ? 180 : turned;
}
