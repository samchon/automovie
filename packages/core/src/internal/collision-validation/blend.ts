/**
 * A candidate-only read with exact endpoint ownership.
 */
export function blend(a: number, b: number, at: number): number {
  return at === 0 ? a : at === 1 ? b : a * (1 - at) + b * at;
}
