export function floor(base: number, bottom: number, width: number): number {
  const k: number = Math.max(0, width - Math.abs(base - bottom)) / width;
  return Math.min(base, bottom) - (width * k * k * k) / 6;
}
