/** Smoothly denser parameterization near `u = 0` (`s = 0.45*u + 0.55*u^2` blended smoothly to 1). */
export function easeSkinCollar(u: number): number {
  return u * (0.55 + 0.45 * u);
}
