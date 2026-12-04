/**
 * A detour's weight at a ratio of the path: 1 at its own ratio, 0 at both
 * ends, a cubic ease (`3u^2 - 2u^3`) on each side, so the path leaves and
 * meets its ends and the detour's peak with no step in its slope.
 * Parameter peak: The detour's ratio.
 * Returns: The reader of the weight in [0, 1] at the path's ratio.
 */
export function prepareHumanArmDetourWeight(peak: number): (ratio: number) => number {
  return (ratio: number): number => {
    if (ratio <= 0 || ratio >= 1) return 0;
    const u: number = ratio <= peak ? ratio / peak : (1 - ratio) / (1 - peak);
    return u * u * (3 - 2 * u);
  };
}
