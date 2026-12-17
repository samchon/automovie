/**
 * γ/2 on the wheeling tractrix, |p| > 1, continuous in φ: atan(P + Q tan φ)
 * jumps by −π each time φ passes π/2 (mod π), and the floor term adds π there.
 */
export function prepareWound(
  big: number,
  q: number,
): (phase: number) => number {
  return (phase: number): number =>
    Math.atan(big + q * Math.tan(phase)) +
    Math.PI * Math.floor((phase + Math.PI / 2) / Math.PI);
}
