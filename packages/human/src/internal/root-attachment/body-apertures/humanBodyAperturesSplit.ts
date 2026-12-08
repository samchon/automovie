import { HUMAN_BODY_APERTURES_SPACING } from "./HUMAN_BODY_APERTURES_SPACING";

/**
 * Split every interval whose end or middle ring is near into SPACING mm
 * steps.
 */
export function humanBodyAperturesSplit(
  heights: readonly number[],
  near: (s: number) => boolean,
  count: (a: number, b: number) => number = (a: number, b: number): number =>
    Math.ceil((b - a) / HUMAN_BODY_APERTURES_SPACING),
): number[] {
  const out: number[] = [heights[0]!];
  const marked: boolean[] = heights.map(near);
  for (let k: number = 0; k + 1 < heights.length; k++) {
    const a: number = heights[k]!;
    const b: number = heights[k + 1]!;
    // An interval no longer than the spacing whose ends are not near is not
    // near in the middle either: the reach round an opening is wider.
    if (
      marked[k] ||
      marked[k + 1] ||
      (b - a > HUMAN_BODY_APERTURES_SPACING && near((a + b) / 2))
    ) {
      const steps: number = count(a, b);
      for (let i: number = 1; i < steps; i++)
        out.push(a + ((b - a) * i) / steps);
    }
    out.push(b);
  }
  return out;
}
