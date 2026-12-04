export function crownShare(
  y: number,
  centre: number,
  top: number,
  floor: number = -Infinity,
): number {
  const u: number = (y - centre) / Math.max(1e-6, top);
  if (u >= 0) return Math.sqrt(Math.max(0, 1 - u * u));
  return Math.max(floor, 1 - (u * u) / 2);
}
