import { BASIS } from "./BASIS";
import { SNAP_FACTORS } from "./SNAP_FACTORS";

/** Integrate all products of unit snap polynomials exactly before division. */
export const COST: readonly (readonly number[])[] = BASIS.map(
  (left: readonly number[]): number[] =>
    BASIS.map((right: readonly number[]): number => {
      let sum: number = 0;
      for (let i: number = 0; i < 4; ++i)
        for (let j: number = 0; j < 4; ++j)
          // 420 is divisible by every integrated monomial's denominator.
          sum +=
            left[i + 4]! *
            SNAP_FACTORS[i]! *
            (right[j + 4]! * SNAP_FACTORS[j]!) *
            (420 / (i + j + 1));
      return sum / 420;
    }),
);
