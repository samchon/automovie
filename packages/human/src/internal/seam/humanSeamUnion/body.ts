export function body(base: number, piece: number, width: number): number {
  const k: number = Math.max(0, width - Math.abs(base - piece)) / width;
  return Math.max(base, piece) + (width * k * k * k) / 6;
}
