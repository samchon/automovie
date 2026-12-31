import type {
  AutoMovieVector3Tuple,
  IAutoMovieCurveMath64,
} from "@automovie/interface";

import { clone } from "./clone";
import { split } from "./split";

/**
 * Subdivide a cubic by positive relative widths.
 *
 * Widths set fractions and need not sum to one; a nonpositive width is refused.
 */
export function partition(
  a: readonly Readonly<AutoMovieVector3Tuple>[],
  widths: readonly number[],
  affine: boolean = false,
): IAutoMovieCurveMath64.Span[] {
  if (widths.length < 2) {
    if (widths.length === 1 && widths[0]! <= 0)
      throw new Error("Positive actual phase widths required");
    return [a.map(clone) as IAutoMovieCurveMath64.Span];
  }
  // Sum each suffix from its own end. Subtracting a wide first span can
  // erase all the following widths, even if their local ratio is one half.
  const shares: number[] = new Array<number>(widths.length - 1);
  let sum: number = widths[widths.length - 1]!;
  if (sum <= 0) throw new Error("Positive actual phase widths required");
  let scale: number = 1;
  for (let i: number = widths.length - 2; i >= 0; --i) {
    const width: number = widths[i]!;
    if (width <= 0) throw new Error("Positive actual phase widths required");
    let part: number = width * scale;
    // Halve both terms together when their sum overflows.
    if (sum + part === Infinity) {
      scale *= 0.5;
      sum *= 0.5;
      part *= 0.5;
    }
    const tail: number = sum;
    sum += part;
    const forward: number = part / sum;
    // A negative entry denotes a cut measured from the far end. The small
    // tail may still be representable after the forward fraction rounds to 1.
    const share: number = forward === 1 ? -(tail / sum) : forward;
    if (share === 0)
      throw new Error("Cubic partition fraction is unresolved in binary64");
    shares[i] = share;
  }
  function cut(
    span: readonly Readonly<AutoMovieVector3Tuple>[],
    share: number,
  ): [IAutoMovieCurveMath64.Span, IAutoMovieCurveMath64.Span] {
    if (share > 0) return split(span, share, affine);
    const [tail, head] = split(
      [span[3]!, span[2]!, span[1]!, span[0]!],
      -share,
      affine,
    );
    head.reverse();
    tail.reverse();
    return [head, tail];
  }
  const out: IAutoMovieCurveMath64.Span[] = [];
  let [first, rest] = cut(a, shares[0]!);
  out.push(first);
  for (let i: number = 1; i < shares.length; ++i) {
    [first, rest] = cut(rest, shares[i]!);
    out.push(first);
  }
  out.push(rest);
  return out;
}
