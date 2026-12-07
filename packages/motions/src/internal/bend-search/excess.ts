/**
 * Whether a reading of the tangle audit is past its allowance.
 */
export function excess(degrees: number): boolean {
  return degrees > 0;
}
