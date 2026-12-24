/**
 * Find the rates of some freedoms with which the speeds at all touches are least, by the sum
 * of their squares.
 *
 * Each freedom is taken less what those before it do already. One that does nothing more has
 * the rate 0, so of several that serve alike the first one moves.
 *
 * @param passes The speeds without any of them.
 */
export function leastSlip(
  columns: readonly IColumn[],
  passes: readonly number[],
): readonly number[] {
  const basis: { readonly column: number; readonly unit: readonly number[]; readonly length: number; readonly parts: readonly number[] }[] = [];
  let left: readonly number[] = passes;
  const wanted: number[] = [];
  const dot = (one: readonly number[], other: readonly number[]): number => one.reduce(
    (sum: number, value: number, index: number): number => sum + value * other[index]!,
    0,
  );
  const less = (
    from: readonly number[],
    what: readonly number[],
    times: number,
  ): readonly number[] => from.map(
    (value: number, index: number): number => value - times * what[index]!,
  );
  columns.forEach(({ speeds, size }: IColumn, column: number): void => {
    let rest: readonly number[] = speeds;
    const parts: number[] = basis.map((): number => 0);
    // Taken off twice, because what is left of a freedom that others nearly give is rounding.
    for (let round: number = 0; round < 2; ++round)
      basis.forEach(({ unit }, index: number): void => {
        const part: number = dot(unit, rest);
        parts[index]! += part;
        rest = less(rest, unit, part);
      });
    const length: number = Math.sqrt(dot(rest, rest));
    if (length <= NOTHING * size) return;
    const unit: readonly number[] = rest.map((value: number): number => value / length);
    const speed: number = dot(unit, left);
    wanted.push(-speed);
    left = less(left, unit, speed);
    basis.push({ column, unit, length, parts });
  });
  const rates: number[] = columns.map((): number => 0);
  for (let index: number = basis.length - 1; index >= 0; --index) {
    const { column, length } = basis[index]!;
    let rate: number = wanted[index]!;
    for (let later: number = index +
      1; later < basis.length; ++later)
      rate -= basis[later]!.parts[index]! * rates[basis[later]!.column]!;
    rates[column] = rate / length;
  }
  return rates;
}

/** Share of what a freedom could move below which its effect is rounding. */
const NOTHING: number = 1e-9;

/** What one freedom does to the speeds at all touches. */
interface IColumn {
  /** Speed at each touch and direction for one unit of its rate. */
  readonly speeds: readonly number[];

  /** The greatest speed that it could give there. */
  readonly size: number;
}
