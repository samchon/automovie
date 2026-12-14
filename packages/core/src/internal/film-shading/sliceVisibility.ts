export function sliceVisibility(
  normal: number,
  length: number,
  low: number,
  high: number,
): number {
  const n: number = normal;
  const h0: number = n + Math.max(low - n, -Math.PI / 2);
  const h1: number = n + Math.min(high - n, Math.PI / 2);
  function arc(h: number): number {
    return (Math.cos(n) + 2 * h * Math.sin(n) - Math.cos(2 * h - n)) / 4;
  }
  return length * (arc(h0) + arc(h1));
}
