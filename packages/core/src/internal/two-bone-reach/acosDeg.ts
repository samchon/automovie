export function acosDeg(x: number): number {
  return (Math.acos(Math.min(1, Math.max(-1, x))) * 180) / Math.PI;
}
