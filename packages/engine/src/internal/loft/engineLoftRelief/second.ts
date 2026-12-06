import { basis } from "./basis";

/** Read `basis` with the weights' second derivatives. */
export function second(
  x: number,
  count: number,
): [number, number[], number[], number[]] {
  const [i, w, d] = basis(x, count);
  const f: number = x - i;
  return [i, w, d, [1 - f, 3 * f - 2, 1 - 3 * f, f]];
}
