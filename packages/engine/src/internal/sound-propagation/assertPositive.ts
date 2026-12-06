/*
 * Refuse a nonpositive speed/frame-rate scalar before delay
 * arithmetic; the caller supplies its diagnostic label.
 */
export function assertPositive(value: number, label: string): void {
  if (value <= 0) throw new Error(`${label} must be positive`);
}
