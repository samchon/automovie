import { expBinary64, logBinary64 } from "../../binary64/binary64Operations";

/** Multiply signed curvatures in log scale until the final exponential. */
export function curvatureProduct(
  logCurvature: number,
  a: number,
  b: number = 1,
): number {
  if (a === 0 || b === 0) return 0;
  return (
    Math.sign(a) *
    Math.sign(b) *
    expBinary64(logCurvature + logBinary64(Math.abs(a)) + logBinary64(Math.abs(b)))
  );
}
