import { digitsOf } from "./digitsOf";
import type { ITrialDigit } from "./ITrialDigit";

/**
 * The fingers of the left hand of `a` and the right hand of `b` in turn, from the side
 * of the thumbs on.
 *
 * Both neighbours of a finger belong to the other hand.
 *
 * @param first Whose index lies outermost.
 */
export function laceDigits(first: "a" | "b"): readonly {
  readonly digit: ITrialDigit;
  /** The one toward the thumbs. */
  readonly before: ITrialDigit | undefined;
  /** The one away from them. */
  readonly after: ITrialDigit | undefined;
}[] {
  const [, ...ofA] = digitsOf("a", "left");
  const [, ...ofB] = digitsOf("b", "right");
  const [outer, inner] = first === "a" ? [ofA, ofB] : [ofB, ofA];
  const row: readonly ITrialDigit[] = outer.flatMap((digit, index) => [digit, ...inner.slice(index, index + 1)]);
  return row.map((digit, index) => ({ digit, before: row[index - 1], after: row[index + 1] }));
}
