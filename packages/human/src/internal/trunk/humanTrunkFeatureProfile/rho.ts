export function rho(u: number, v: number, half: number, lower: number, upper: number): number {
  return Math.hypot(u / half, v < 0 ? -v / lower : v / upper);
}
