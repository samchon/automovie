import { MACHEP } from "./MACHEP";
import { polevl } from "./polevl";

/**
 * The complete elliptic integral of the first kind, `K(m)` (`ellpk`, which
 * takes the complementary parameter `m1 = 1 - m`).
 *
 * @param m1 The complementary parameter, `1 - m`.
 * @returns `K`.
 * @throws {Error} For a negative `m1`, outside the domain.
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

/*
 * `log(4)`, `ellpk`'s `C1`.
 */
const C1: number = 1.3862943611198906;

/*
 * `ellpk`'s numerator coefficients.
 */
const K_P: readonly number[] = [
  0.00013798286460627325, 0.002280257240058756, 0.007974040132204152,
  0.00985821379021226, 0.006874896874499499, 0.006189010336376876,
  0.008790782739527438, 0.014938044891680526, 0.0308851465246712,
  0.09657359028116902, 1.3862943611198906,
];

/*
 * `ellpk`'s logarithm coefficients.
 */
const K_Q: readonly number[] = [
  0.00002940789550485985, 0.0009141847238659173, 0.005940583037531678,
  0.01548505166497624, 0.023908960271592488, 0.030120471522760404,
  0.037377431417382326, 0.04882803475709983, 0.07031249969639575,
  0.12499999999987083, 0.5,
];
