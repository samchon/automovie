/** Plan time elapsed within a step, in units of the film step duration. */
export function walkTempoStepProgress(amplitude: number, u: number): number {
  return u + amplitude * (u / 2 - Math.sin(2 * Math.PI * u) / (4 * Math.PI));
}
