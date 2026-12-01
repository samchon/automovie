import {
  overflowsBinary64Math,
} from "../../../math/internal/overflowsBinary64Math";

/*
 * Resolve one segment's local [cubic, quadratic, derivative, value] powers.
 */
export function resolvePchipPowers(
  width: number,
  secant: number,
  value: number,
  startDerivative: number,
  endDerivative: number,
): [number, number, number, number] {
  const t: number = (startDerivative + endDerivative - 2 * secant) / width;
  const slope: number = (secant - startDerivative) / width;
  const powers: [number, number, number, number] = [
    t / width,
    slope - t,
    startDerivative,
    value,
  ];
  // Narrow widths can overflow the computed powers even for valid knots. The
  // operands are tested before their difference can meet another infinity.
  if (
    overflowsBinary64Math(t) ||
    overflowsBinary64Math(slope) ||
    powers.some(overflowsBinary64Math)
  )
    throw new Error("Spline power coefficients must be finite");
  return powers;
}
