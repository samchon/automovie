import { overflowsBinary64 } from "../binary64/overflowsBinary64";

/**
 * Resolve one segment's local [cubic, quadratic, derivative, value] powers.
 */
export function resolvePchipPowers(
  width: number,
  secant: number,
  value: number,
  startDerivative: number,
  endDerivative: number,
): [number, number, number, number] {
  // Scale the three slopes together before subtracting large terms. For an
  // affine segment even a slope above half the maximum has zero curvature.
  const factor: number =
    Math.max(Math.abs(secant), Math.abs(startDerivative), Math.abs(endDerivative)) >
    Number.MAX_VALUE / 4 ? 4 : 1;
  const m: number = secant / factor;
  const a: number = startDerivative / factor;
  const b: number = endDerivative / factor;
  const t: number = (a + b - 2 * m) / width;
  const slope: number = (m - a) / width;
  // Refuse overflowing divided differences before combining their signs.
  if (overflowsBinary64(t) || overflowsBinary64(slope))
    throw new Error("Spline power coefficients must be finite");
  const powers: [number, number, number, number] = [
    (t / width) * factor,
    (slope - t) * factor,
    startDerivative,
    value,
  ];
  // A second division or restoring the original scale can overflow.
  if (powers.some(overflowsBinary64))
    throw new Error("Spline power coefficients must be finite");
  return powers;
}
