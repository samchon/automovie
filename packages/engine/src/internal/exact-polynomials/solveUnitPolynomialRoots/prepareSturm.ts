import { type IMotionKeyFraction } from "../motionKeyFraction";
import type { ISturm } from "./ISturm";
import type { ISturmPoint } from "./ISturmPoint";
import { divide } from "./divide";
import { signAt } from "./signAt";
import { sturm } from "./sturm";

/**
 * Prepare the Sturm sequence of a polynomial's square-free part.
 *
 * `reduceContent` makes each term primitive, as FLINT's primitive remainder
 * sequence does.
 */
export function prepareSturm(
  polynomial: bigint[],
  reduceContent: boolean = false,
): ISturm {
  let sequence: bigint[][] = sturm(polynomial, reduceContent);
  const gcd: bigint[] = sequence.at(-1)!;
  const squareFree: bigint[] =
    gcd.length > 1 ? divide(polynomial, gcd).quotient : polynomial;
  if (squareFree !== polynomial) sequence = sturm(squareFree, reduceContent);
  return {
    squareFree,
    at(x: IMotionKeyFraction): ISturmPoint {
      let previous: number = 0;
      let variations: number = 0;
      let root: boolean = false;
      for (const [i, term] of sequence.entries()) {
        const sign: number = signAt(term, x);
        if (i === 0) root = sign === 0;
        if (sign === 0) continue;
        if (previous * sign < 0) ++variations;
        previous = sign;
      }
      return { root, variations };
    },
  };
}
