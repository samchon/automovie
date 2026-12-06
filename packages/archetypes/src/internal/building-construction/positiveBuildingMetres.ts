/**
 * Admit a strictly positive metre dimension and retain its value.
 */
export function positiveBuildingMetres(value: number, path: string): number {
  if (value <= 0) throw new Error(`${path} must be positive`);
  return value;
}
