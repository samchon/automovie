import { binary64SumProductsSign } from "../binary64/binary64SumProductsSign";
import { directionTurn } from "./directionTurn";

/** Parallel planes do not form a corner. Admit a nonzero turn at the limit. */
export function weakDirectionPair(
  a: readonly [number, number],
  b: readonly [number, number],
  minimum: number,
): boolean {
  const sign = directionTurn(a, b);
  return sign !== 0 && binary64SumProductsSign([
    [sign * a[0], b[1]], [-sign * a[1], b[0]], [-minimum],
  ]) === -1;
}
