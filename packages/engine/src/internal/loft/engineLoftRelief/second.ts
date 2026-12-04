import { basis } from "./basis";

/*
 * basis with the weights' second derivatives with respect to x.
 */
export function second(
  x: number,
  count: number,
): [number, number[], number[], number[]] {
  const [i, w, d] = basis(x, count);
  const f: number = x - i;
  return [i, w, d, [1 - f, 3 * f - 2, 1 - 3 * f, f]];
}
