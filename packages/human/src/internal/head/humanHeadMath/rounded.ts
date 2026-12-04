export function rounded(a: number, b: number, r: number): number {
  return (
    Math.min(-r, Math.max(a, b)) +
    Math.hypot(Math.max(a + r, 0), Math.max(b + r, 0))
  );
}
