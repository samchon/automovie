import { quadraticRoots } from "../polynomial-roots/quadraticRoots";

/**
 * Find the first and the last share between two others at which a quadratic is not above 0.
 *
 * Such shares form closed intervals, whose ends are roots or the given shares. Between two intervals the
 * quadratic is above 0, so the answer is what encloses them.
 *
 * @param half Half of the linear coefficient.
 */
export function spanBelow(
  square: number,
  half: number,
  constant: number,
  from: number,
  to: number,
): readonly [number, number] | null {
  const isBelow = (share: number): boolean => (square * share + 2 * half) * share + constant <= 0;
  const [atFrom, atTo] = [isBelow(from), isBelow(to)];
  if (atFrom && atTo) return [from, to];
  const inside: readonly number[] = quadraticRoots(square, 2 * half, constant)
    .filter((root) => root >= from && root <= to);
  const first: number = atFrom ? from : Math.min(...inside, atTo ? to : Infinity);
  const last: number = atTo ? to : Math.max(...inside, atFrom ? from : -Infinity);
  return first <= last ? [first, last] : null;
}
