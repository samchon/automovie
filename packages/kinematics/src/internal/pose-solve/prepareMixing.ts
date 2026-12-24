/**
 * Prepare the search for the value that a function gives back unchanged.
 *
 * Each pair of a value and its answer shows how the remainder, answer less value, changes
 * with the value. The next value is the one at which all these changes together leave the
 * least remainder. So a function of `n` numbers that is linear is solved after `n` + 1 pairs
 * at most, as by one block of equations, and it does not matter whether its own repetition
 * would come to rest.
 *
 * It follows D. G. Anderson, "Iterative procedures for nonlinear integral equations", 1965,
 * which is known by its rule and was not opened.
 *
 * @param weights Weight of the square of each number of the remainder.
 * @returns A function that takes a value with its answer and gives the next value.
 */
export function prepareMixing(
  weights: Float64Array,
): (
  value: Float64Array,
  answer: Float64Array,
) => Float64Array {
  const product = (a: Float64Array, b: Float64Array): number => a.reduce(
    (sum: number, one: number, index: number): number => sum + weights[index]! * one * b[index]!,
    0,
  );
  const less = (
    from: Float64Array,
    share: number,
    other: Float64Array,
  ): Float64Array => from.map(
    (one: number, index: number): number => one - share * other[index]!,
  );
  let known: IMixedChange[] = [];
  let before: IMixedChange | null = null;
  return (value: Float64Array, answer: Float64Array): Float64Array => {
    const remainder: Float64Array = less(answer, 1, value);
    // As many changes as there are numbers tell all of a linear function, so it was none.
    if (known.length >= weights.length) known = [];
    else if (before !== null) {
      let change: IMixedChange = {
        remainder: less(remainder, 1, before.remainder),
        answer: less(answer, 1, before.answer),
      };
      const whole: number = Math.sqrt(
        product(change.remainder, change.remainder),
      );
      // Twice, because rounding would bring earlier directions back.
      for (let pass: number = 0; pass < 2; ++pass)
        for (const one of known) {
          const share: number = product(one.remainder, change.remainder);
          change =
            { remainder: less(change.remainder, share, one.remainder), answer: less(change.answer, share, one.answer) };
        }
      const length: number = Math.sqrt(
        product(change.remainder, change.remainder),
      );
      if (length > NEW * whole)
        known.push({ remainder: change.remainder.map((one: number): number => one / length), answer: change.answer.map((
          one: number,
        ): number => one / length) });
    }
    before = { remainder, answer };
    return known.reduce(
      (next: Float64Array, one: IMixedChange): Float64Array =>
        less(next, product(one.remainder, remainder), one.answer),
      answer,
    );
  };
}

/** Part of a change that has to be new against all changes before it. */
const NEW: number = 1e-8;

/** One direction in which the remainder is known to change, of length 1, with the change of the answer. */
interface IMixedChange {
  readonly remainder: Float64Array;
  readonly answer: Float64Array;
}
