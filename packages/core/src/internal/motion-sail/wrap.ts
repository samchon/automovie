export function wrap(angle: number): number {
  return ((((angle + 180) % 360) + 360) % 360) - 180;
}
