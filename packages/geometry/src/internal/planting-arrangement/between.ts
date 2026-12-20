/** One sample mapped into `[min, max]`. */
export function between(min: number, max: number, sample: number): number {
  return min + (max - min) * sample;
}
