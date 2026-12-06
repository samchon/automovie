export function atLeast(value: number, limit: number, label: string): void {
  if (value < limit) throw new Error(`${label} must be >= ${limit}`);
}
