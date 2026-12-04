export function softMax(a: number, b: number, width: number): number {
  const h: number = Math.max(width - Math.abs(a - b), 0) / width;
  return Math.max(a, b) + (h * h * h * width) / 6;
}
