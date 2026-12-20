import { powBinary64 } from "../../binary64/binary64Operations/powBinary64";
import { bracketedBisection } from "../../numeric-search/bracketedSearch/bracketedBisection";
import { weight } from "../engineConicArcField/weight";
import { NUMBER } from "../engineConicFieldJet/NUMBER";

/**
 * Read the bounded native-turn partition that splits numerical quadrature.
 *
 * Normalized extents preserve its angular meaning.
 */
export function turned(a: number, b: number, r: number, share: number): number {
  const scale: number = Math.max(a, b);
  const A: number = a / scale;
  const B: number = b / scale;
  const w: number = weight(NUMBER, r);
  const target: number = share * Math.PI;
  function before(t: number): boolean {
    const s: number = 1 - t;
    const D: number = s * s + 2 * w * t * s + t * t;
    const D1: number = -2 * s + 2 * w * (1 - 2 * t) + 2 * t;
    const x: number = A * (s * s + 2 * w * t * s);
    const y: number = B * (2 * w * t * s + t * t);
    const dx: number = (-2 * s * A + 2 * w * (1 - 2 * t) * A) * D - x * D1;
    const dy: number = (2 * w * (1 - 2 * t) * B + 2 * t * B) * D - y * D1;
    return Math.atan2(dy, dx) - Math.PI / 2 + Math.atan2(y, x) < target;
  }
  return bracketedBisection(before, 0, 1, powBinary64(2, -60), "middle");
}
