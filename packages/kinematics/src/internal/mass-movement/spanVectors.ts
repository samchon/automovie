/**
 * Give unit vectors square to each other that span the same space.
 *
 * The longest vector that is left goes first, so the answer does not hang on small ones.
 *
 * @param vectors Of about unit length.
 * @param besides Unit vectors square to each other that are taken out first. The answer is
 *   square to them.
 */
export function spanVectors(
  vectors: readonly (readonly number[])[],
  besides: readonly (readonly number[])[] = [],
): readonly (readonly number[])[] {
  const basis: (readonly number[])[] = [];
  let left: readonly (readonly number[])[] = vectors.map((vector) =>
    reduce(vector, besides),
  );
  for (;;) {
    let [longest, length]: [readonly number[] | null, number] = [
      null,
      DEPENDENT,
    ];
    for (const vector of left) {
      const own: number = Math.hypot(...vector);
      if (own > length) [longest, length] = [vector, own];
    }
    if (!longest) return basis;
    // The second time takes away what the first one left by rounding.
    const again: readonly number[] = reduce(
      longest.map((value) => value / length),
      [...besides, ...basis],
    );
    const size: number = Math.hypot(...again);
    const unit: readonly number[] = again.map((value) => value / size);
    basis.push(unit);
    left = left.map((vector) => reduce(vector, [unit]));
  }
}

/** Length of what is left of a unit vector below which it depends on others. */
const DEPENDENT: number = 1e-9;

function reduce(
  vector: readonly number[],
  basis: readonly (readonly number[])[],
): readonly number[] {
  let left: readonly number[] = vector;
  for (const one of basis) {
    const along: number = left.reduce(
      (sum, value, row) => sum + value * one[row]!,
      0,
    );
    left = left.map((value, row) => value - along * one[row]!);
  }
  return left;
}
