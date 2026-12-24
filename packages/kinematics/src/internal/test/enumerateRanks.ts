/** Rows of a rank for {@link enumerateRanks}. */
type EnumeratedRank = {
  readonly rows: readonly (readonly number[])[];
  readonly lower: readonly number[];
  readonly upper: readonly number[];
};

/**
 * Solve ranks with ranges inside a box by trying everything: each side of each row
 * of a rank with each set of limits that could be active.
 *
 * It is for two or three unknowns, where that is a few thousand small systems. It
 * shares no step with an active set that grows and shrinks.
 */
export function enumerateRanks(size: number, half: number, ranks: readonly EnumeratedRank[]): number[] {
  type Limit = { readonly row: readonly number[]; readonly value: number; readonly equal: boolean };
  const ridge: number = 1e-9;
  const dot = (left: readonly number[], right: ArrayLike<number>): number => left.reduce((sum, value, index) => sum + value * right[index]!, 0);
  const eliminate = (matrix: number[][], right: number[]): number[] | null => {
    const count: number = right.length;
    for (let pivot: number = 0; pivot < count; ++pivot) {
      let best: number = pivot;
      for (let row: number = pivot + 1; row < count; ++row) if (Math.abs(matrix[row]![pivot]!) > Math.abs(matrix[best]![pivot]!)) best = row;
      if (Math.abs(matrix[best]![pivot]!) < 1e-13) return null;
      [matrix[pivot], matrix[best]] = [matrix[best]!, matrix[pivot]!];
      [right[pivot], right[best]] = [right[best]!, right[pivot]!];
      for (let row: number = 0; row < count; ++row) {
        if (row === pivot) continue;
        const factor: number = matrix[row]![pivot]! / matrix[pivot]![pivot]!;
        for (let column: number = pivot; column < count; ++column) matrix[row]![column] = matrix[row]![column]! - factor * matrix[pivot]![column]!;
        right[row] = right[row]! - factor * right[pivot]!;
      }
    }
    return right.map((value, index) => value / matrix[index]![index]!);
  };
  const serve = (limits: readonly Limit[], { rows, lower, upper }: EnumeratedRank): number[] => {
    const equal: readonly Limit[] = limits.filter((limit) => limit.equal);
    const open: readonly Limit[] = limits.filter((limit) => !limit.equal);
    let sets: Limit[][] = [[]];
    for (const limit of open) sets = [...sets, ...sets.filter((set) => set.length < size).map((set) => [...set, limit])];
    let least: number = Infinity;
    let answer: number[] = [];
    for (let pattern: number = 0; pattern < 3 ** rows.length; ++pattern) {
      const sides: number[] = rows.map((_, index) => Math.floor(pattern / 3 ** index) % 3);
      for (const set of sets) {
        const held: readonly Limit[] = [...equal, ...set];
        const count: number = size + held.length;
        const matrix: number[][] = Array.from({ length: count }, (_, row): number[] => Array.from({ length: count }, (__, column): number =>
          row === column ? (row < size ? ridge : held[row - size]!.equal ? -1e-12 : 0) : 0));
        const right: number[] = Array.from({ length: count }, (): number => 0);
        rows.forEach((row, index): void => {
          if (sides[index] === 0) return;
          const target: number = sides[index] === 1 ? lower[index]! : upper[index]!;
          row.forEach((value, column): void => {
            right[column] = right[column]! + value * target;
            row.forEach((other, at): void => {
              matrix[column]![at] = matrix[column]![at]! + value * other;
            });
          });
        });
        held.forEach((limit, index): void => {
          limit.row.forEach((value, column): void => {
            matrix[column]![size + index] = value;
            matrix[size + index]![column] = value;
          });
          right[size + index] = limit.value;
        });
        const point: number[] | null = eliminate(matrix, right);
        if (!point || open.some((limit) => dot(limit.row, point) > limit.value + 1e-8) || equal.some((limit) => Math.abs(dot(limit.row, point) - limit.value) > 1e-7)) continue;
        const cost: number = rows.reduce((sum, row, index) => {
          const value: number = dot(row, point);
          return sum + Math.max(0, lower[index]! - value, value - upper[index]!) ** 2;
        }, ridge * point.slice(0, size).reduce((sum, value) => sum + value * value, 0));
        if (cost < least) {
          least = cost;
          answer = point.slice(0, size);
        }
      }
    }
    return answer;
  };

  const limits: Limit[] = Array.from({ length: 2 * size }, (_, index): Limit => ({
    row: Array.from({ length: size }, (__, column): number => column === index >> 1 ? (index % 2 ? -1 : 1) : 0), value: half, equal: false,
  }));
  for (const rank of ranks) {
    const point: number[] = serve(limits, rank);
    rank.rows.forEach((row, index): void => {
      const value: number = dot(row, point);
      if (value < rank.lower[index]! - 1e-6 || value > rank.upper[index]! + 1e-6) limits.push({ row, value, equal: true });
      else {
        limits.push({ row, value: rank.upper[index]!, equal: false });
        limits.push({ row: row.map((entry) => -entry), value: -rank.lower[index]!, equal: false });
      }
    });
  }
  return serve(limits, { rows: [], lower: [], upper: [] });
}
