/**
 * The quintic Hermite span from `a` to `b` over `h` seconds with the given
 * rates and no acceleration at either end, read at `u` along it; with both
 * rates 0 it is the minimum-jerk profile.
 */
export function prepareHumanInfluenceQuintic(
  a: number,
  b: number,
  ra: number,
  rb: number,
  h: number,
): (u: number) => number {
  const change: number = b - a;
  return (u: number): number => {
    const u3: number = u * u * u;
    const u4: number = u3 * u;
    const u5: number = u4 * u;
    const rise: number = 10 * u3 - 15 * u4 + 6 * u5;
    return (
      a +
      change * rise +
      h *
        (ra * (u - 6 * u3 + 8 * u4 - 3 * u5) + rb * (-4 * u3 + 7 * u4 - 3 * u5))
    );
  };
}
