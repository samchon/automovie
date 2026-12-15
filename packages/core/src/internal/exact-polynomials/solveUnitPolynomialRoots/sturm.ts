import { derivative } from "./derivative";
import { primitive } from "./primitive";
import { pseudoRemainder } from "./pseudoRemainder";

/**
 * Build a polynomial's Sturm sequence from negated pseudo-remainders.
 *
 * The last term is the greatest common divisor of the polynomial and its
 * derivative. `reduceContent` makes each term primitive.
 */
export function sturm(p: bigint[], reduceContent: boolean): bigint[][] {
  const sequence: bigint[][] = reduceContent
    ? [primitive(p), primitive(derivative(p))]
    : [p, derivative(p)];
  while (sequence.at(-1)!.length > 1) {
    const next: bigint[] = pseudoRemainder(
      sequence.at(-2)!,
      sequence.at(-1)!,
    );
    if (next.length === 0) break;
    for (let i: number = 0; i < next.length; ++i) next[i] = -next[i]!;
    sequence.push(reduceContent ? primitive(next) : next);
  }
  return sequence;
}
