/**
 * The body path's share is sin²(pi s), zero at each end and one at
 * mid-swing. At both ends the two paths coincide and the weight has zero
 * slope, so the blend adds neither velocity nor acceleration to the plant.
 * @param amount The swing clock, 0 to 1.
 * @returns The weight.
 */
export function weightQuadrupedSwingChord(amount: number): number {
  const s: number = Math.sin(Math.PI * Math.min(1, Math.max(0, amount)));
  return s * s;
}
