import { mixCoordinate } from "../curve/engineCurveMath64/mixCoordinate";

/** Each level leaves its last entry in place as a right-hand control. */
export function splitBernsteinScalar(
  c: readonly number[],
  t: number,
): [number[], number[]] {
  const right: number[] = c.slice();
  const left: number[] = new Array<number>(c.length);
  if (t === 0) return [left.fill(right[0]!), right];
  if (t === 1) return [right, left.fill(right.at(-1)!)];
  for (let n: number = right.length; n > 0; --n) {
    left[right.length - n] = right[0]!;
    for (let i: number = 1; i < n; ++i)
      right[i - 1] = mixCoordinate(right[i - 1]!, right[i]!, t);
  }
  return [left, right];
}
