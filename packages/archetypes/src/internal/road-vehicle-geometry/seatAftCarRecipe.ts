/** Estimate the seat reference distance aft of the heel from seat height. */
export function seatAftCarRecipe(seatHeight: number): number {
  const z: number = seatHeight * 1000;
  return (793.7 + 0.903387 * z - 0.00225518 * z * z) / 1000;
}
