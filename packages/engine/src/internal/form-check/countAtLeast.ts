export function countAtLeast(
  value: number,
  least: number,
  label: string,
): void {
  if (value < least)
    throw new Error(`${label} must be a safe integer >= ${least}`);
}
