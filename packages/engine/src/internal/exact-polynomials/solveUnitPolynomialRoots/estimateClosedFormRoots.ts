import {
  makeMotionKeyFraction,
  roundMotionKeyFraction,
} from "../motionKeyFraction";

/**
 * Estimate real roots in closed form, treating the polynomial as at most cubic.
 *
 * Candidates from FCL ae86ecde788086110f8a4cea54ae1949df8a21d3,
 * `polysolver-inl.h`.
 */
export function estimateClosedFormRoots(p: readonly bigint[]): number[] {
  const leading: bigint = p.at(-1)!;
  const constant: number = roundMotionKeyFraction(
    makeMotionKeyFraction(p[0]!, leading),
  );
  if (p.length === 2) return [-constant];
  const linear: number = roundMotionKeyFraction(
    makeMotionKeyFraction(p[1]!, leading),
  );
  if (p.length === 3) {
    const half: number = linear / 2;
    const root: number = Math.sqrt(half * half - constant);
    return [-half + root, -half - root];
  }
  const quadratic: number = roundMotionKeyFraction(
    makeMotionKeyFraction(p[2]!, leading),
  );
  const shift: number = quadratic / 3;
  const a: number = linear / 3 - shift * shift;
  const b: number = (constant + shift * (2 * shift * shift - linear)) / 2;
  const cube: number = a * a * a;
  const discriminant: number = b * b + cube;
  if (discriminant === 0) {
    const root: number = Math.cbrt(-b);
    return [2 * root - shift, -root - shift];
  }
  if (discriminant < 0) {
    const angle: number = Math.acos(-b / Math.sqrt(-cube)) / 3;
    const radius: number = 2 * Math.sqrt(-a);
    return [0, 1, 2].map(
      (phase: number): number =>
        radius * Math.cos(angle + phase * ((2 * Math.PI) / 3)) - shift,
    );
  }
  const root: number = Math.cbrt(Math.sqrt(discriminant) + Math.abs(b));
  return [(b > 0 ? -root + a / root : root - a / root) - shift];
}
