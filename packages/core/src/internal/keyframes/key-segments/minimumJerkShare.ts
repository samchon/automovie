export function minimumJerkShare(u: number): number {
  return u > 0.5
    ? 1 - minimumJerkShare(1 - u)
    : u * u * u * (10 + u * (-15 + 6 * u));
}
