import { MACHEP } from "./MACHEP";
import { polevl } from "./polevl";

/**
 * Compute the complete elliptic integral of the first kind from `m1 = 1 - m`.
 *
 * Port of Cephes `ellpk`. Throws for a negative `m1`.
 */
export function firstKind(m1: number): number {
  if (m1 < 0) throw new Error(`ellpk: m1 ${m1} is negative`);
  if (m1 > 1) {
    return firstKind(1 / m1) / Math.sqrt(m1);
  }
  if (m1 > MACHEP) return polevl(m1, K_P) - Math.log(m1) * polevl(m1, K_Q);
  if (m1 === 0) return Infinity;
  return C1 - 0.5 * Math.log(m1);
}

/** log(4), the `C1` of Cephes `ellpk`. */
const C1: number = 1.3862943611198906;

/** Cephes `ellpk` numerator coefficients. */
const K_P: readonly number[] = [
  0.00013798286460627325, 0.002280257240058756, 0.007974040132204152,
  0.00985821379021226, 0.006874896874499499, 0.006189010336376876,
  0.008790782739527438, 0.014938044891680526, 0.0308851465246712,
  0.09657359028116902, 1.3862943611198906,
];

/** Cephes `ellpk` logarithm coefficients. */
const K_Q: readonly number[] = [
  0.00002940789550485985, 0.0009141847238659173, 0.005940583037531678,
  0.01548505166497624, 0.023908960271592488, 0.030120471522760404,
  0.037377431417382326, 0.04882803475709983, 0.07031249969639575,
  0.12499999999987083, 0.5,
];
