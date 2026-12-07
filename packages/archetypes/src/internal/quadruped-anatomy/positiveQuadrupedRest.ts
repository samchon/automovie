/**
 * Admit a positive transition clock without supplying a biological duration.
 */
export function positiveQuadrupedRest(value: number, name: string): number {
  if (value <= 0) throw new RangeError(`Rest ${name} must be positive`);
  return value;
}
