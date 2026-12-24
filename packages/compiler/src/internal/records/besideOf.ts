/**
 * Give the address of a further version of a unit. Every other address begins with a number, so
 * none of them is the same.
 */
export function besideOf(unit: string, version: string): string {
  return `+${unit}|${version}`;
}
