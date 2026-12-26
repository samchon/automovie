import { powBinary64 } from "../../binary64/binary64Operations/powBinary64";
import { bracketedBisection } from "../../numeric-search/bracketedSearch/bracketedBisection";
import { cosBinary64, sinBinary64 } from "../../binary64/binary64Operations";

/**
 * Read the bounded native-turn partition that splits numerical quadrature.
 *
 * Normalized extents preserve its angular meaning.
 */
export function turned(a: number, b: number, r: number, share: number): number {
  const scale: number = Math.max(a, b);
  const A: number = a / scale;
  const B: number = b / scale;
  const oneMinusR: number = 1 - r;
  const twoR: number = 2 * r;
  if (share <= 0) return 0;
  if (share >= 1) return 1;
  const target: number = share * Math.PI;
  const sinTarget: number = sinBinary64(target);
  const cosTarget: number = share === 0.5 ? 0 : cosBinary64(target);
  // Tangent angle - pi/2 = atan2(u1, v1) and polar angle = atan2(u2, v2),
  // both in (0, pi/2), so their sum lies in (0, pi) and sum < target iff
  // sin(target - (alpha + beta)) > 0.
  function before(t: number): boolean {
    const s: number = 1 - t;
    const u1: number = A * t * (s * oneMinusR + r * t);
    const v1: number = B * s * (t * oneMinusR + r * s);
    const u2: number = B * t * (t * oneMinusR + twoR * s);
    const v2: number = A * s * (s * oneMinusR + twoR * t);
    return (v1 * v2 - u1 * u2) * sinTarget > (u1 * v2 + v1 * u2) * cosTarget;
  }
  return bracketedBisection(before, 0, 1, powBinary64(2, -60), "middle");
}
