import { angleBetween } from "./angleBetween";

/**
 * The change of γ/2 on a tractrix with a stable steady state, |p| < 1.
 *
 * With r = tan(γ* / 2) = p / (1 + sqrt(1 − p²)) the Möbius coordinate
 * q = (u − r) / (1 − r u) decays as e^(−λ s), λ = sqrt(1 − p²) / d, and
 * u = (q + r) / (1 + r q). As q moves monotonically, the point
 * (1 + r q, q + r), whose angle is γ/2, runs along a straight segment that
 * misses the origin (it would need r² = 1), so the angle it sweeps is the
 * angle between its ends. Each end is scaled by a positive factor, 1/|q₀| and
 * then 1/e^(−λs) when that exceeds 1, so neither overflows on a long reverse.
 */
export function prepareSettling(
  p: number,
  drawbar: number,
  start: number,
): (s: number) => number {
  const root: number = Math.sqrt((1 - p) * (1 + p));
  const steady: number = Math.asin(p);
  const r: number = p / (1 + root);
  const q0: number =
    Math.sin((start - steady) / 2) / Math.cos((start + steady) / 2);
  if (q0 === 0) return (): number => 0;
  const sign: number = Math.sign(q0);
  const inverse: number = 1 / Math.abs(q0);
  const ratio: number = root / drawbar;
  const slant: number = r * sign;
  const scaled: number = r * inverse;
  const x0: number = inverse + slant;
  const y0: number = sign + scaled;
  return (s: number): number => {
    const exponent: number = ratio * s;
    if (exponent >= 0) {
      const decay: number = Math.exp(-exponent);
      return angleBetween(
        x0,
        y0,
        inverse + slant * decay,
        sign * decay + scaled,
      );
    }
    const growth: number = Math.exp(exponent);
    return angleBetween(
      x0,
      y0,
      inverse * growth + slant,
      sign + scaled * growth,
    );
  };
}
