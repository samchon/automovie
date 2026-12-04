export function width(height: number, halfExtent: number): number {
  const w: number = Math.min(Math.abs(height), Math.abs(halfExtent)) / 2;
  if (w <= 0) throw new Error(`A piece of height ${height} and half extent ${halfExtent} mm has no blend width`);
  return w;
}
