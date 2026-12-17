/** Interpolate one seeded sample between an authored range's ends. */
export function stableInterpolate(
  from: number,
  to: number,
  ratio: number,
): number {
  return from * (1 - ratio) + to * ratio;
}
