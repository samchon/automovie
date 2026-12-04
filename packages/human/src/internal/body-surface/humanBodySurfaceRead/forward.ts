export function forward(a: number, b: number): number {
  const d: number = (b - a) % (2 * Math.PI);
  return d < -1e-12 ? d + 2 * Math.PI : Math.max(0, d);
}
