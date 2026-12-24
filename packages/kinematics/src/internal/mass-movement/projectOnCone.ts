import type { IConeProjection } from "./IConeProjection";

/**
 * Find the nearest point that a sum of directions with factors of 0 and above can reach.
 *
 * The direction that points best to what is left joins, and the best factors of all that
 * joined are found. Where one of them would fall below 0, the way there is gone until the
 * first one is 0, and that one leaves again. At the end no direction points to what is left,
 * so what is left is square to a plane that parts the target from all sums.
 *
 * @param ways Unit directions.
 * @returns Nothing where the search did not end.
 * @reference Lawson and Hanson, Solving Least Squares Problems, Prentice-Hall, 1974,
 *   chapter 23, algorithm NNLS: which direction joins, and the step back to 0.
 */
export function projectOnCone(
  ways: readonly (readonly number[])[],
  target: readonly number[],
): IConeProjection | undefined {
  const size: number = measure(target);
  const parts: number[] = ways.map(() => 0);
  let away: readonly number[] = target;
  let joined: number[] = [];
  const passed: Set<number> = new Set();
  for (let step: number = 0; step <= STEPS * ways.length; ++step) {
    let best: number = -1;
    let most: number = ROUNDING * size;
    for (const [way, direction] of ways.entries()) {
      const gain: number = multiply(direction, away);
      if (gain > most && !joined.includes(way) && !passed.has(way))
        [best, most] = [way, gain];
    }
    if (best < 0) return { away, parts };

    joined.push(best);
    for (;;) {
      const found: readonly number[] | undefined = fit(
        joined.map((way) => ways[way]!),
        target,
      );
      if (!found) {
        joined = joined.filter((way) => way !== best);
        break;
      }
      let [part, least]: [number, number] = [1, -1];
      for (const [index, way] of joined.entries()) {
        if (found[index]! > 0) continue;
        const reached: number = parts[way]! / (parts[way]! -
          found[index]!) ||
          0;
        if (least < 0 || reached < part) [part, least] = [reached, way];
      }
      for (const [index, way] of joined.entries())
        parts[way]! +=
        part * (found[index]! -
        parts[way]!);
      if (least < 0) break;
      parts[least] = 0;
      joined = joined.filter((way) => way !== least);
    }
    // A direction that left at once would only join again.
    if (joined.includes(best)) passed.clear();
    else passed.add(best);
    away =
      target.map((value, row) => joined.reduce((left, way) => left - parts[way]! * ways[way]![row]!, value));
  }
  return undefined;
}

/** Part of the size below which a direction brings nothing nearer, as the sums round. */
const ROUNDING: number = 1e-12;

/** Length of what is left of a unit direction below which it depends on others. */
const DEPENDENT: number = 1e-9;

/** Steps for each direction after which the search ends. The answer is then not trusted. */
const STEPS: number = 3;

/** Find the factors of independent directions whose sum is nearest to a target. */
function fit(
  columns: readonly (readonly number[])[],
  target: readonly number[],
): readonly number[] | undefined {
  const basis: (readonly number[])[] = [];
  const upper: (readonly number[])[] = [];
  for (const column of columns) {
    const told: number[] = basis.map(() => 0);
    let left: readonly number[] = column;
    // The second time takes away what the first one left by rounding.
    for (let time: number = 0; time < 2; ++time)
      for (const [index, one] of basis.entries()) {
        const along: number = multiply(one, left);
        told[index]! += along;
        left = left.map((value, row) => value - along * one[row]!);
      }
    const length: number = measure(left);
    if (length <= DEPENDENT) return undefined;
    basis.push(left.map((value) => value / length));
    upper.push([...told, length]);
  }
  const values: number[] = basis.map((one) => multiply(one, target));
  for (let index: number = values.length - 1; index >= 0; --index) {
    for (let later: number = index +
      1; later < values.length; ++later)
      values[index]! -= upper[later]![index]! * values[later]!;
    values[index]! /= upper[index]![index]!;
  }
  return values;
}

function multiply(a: readonly number[], b: readonly number[]): number {
  return a.reduce((sum, value, row) => sum + value * b[row]!, 0);
}

function measure(vector: readonly number[]): number {
  return Math.sqrt(multiply(vector, vector));
}
