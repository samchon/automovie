import { polevl } from "./polevl";

/**
 * The complete elliptic integral of the second kind, `E(m)` (`ellpe`).
 *
 * @param m The parameter.
 * @returns `E`.
 * @throws {Error} For `m` above 1, outside the domain.
 */
export function secondKind(m: number): number {
  const x: number = 1 - m;
  if (x <= 0) {
    if (x === 0) return 1;
    throw new Error(`ellpe: m ${m} exceeds 1`);
  }
  if (x > 1) return secondKind(1 - 1 / x) * Math.sqrt(x);
  return polevl(x, E_P) - Math.log(x) * (x * polevl(x, E_Q));
}

/*
 * `ellpe`'s numerator coefficients.
 */
const E_P: readonly number[] = [
  0.0001535525773010133, 0.0025088849216360204, 0.008687868165658896,
  0.010735094905607619, 0.007773954925167871, 0.007583952894135147,
  0.011568843681057412, 0.021831799601555724, 0.05680519456178606,
  0.44314718056099084, 1,
];

/*
 * `ellpe`'s logarithm coefficients.
 */
const E_Q: readonly number[] = [
  0.000032795489857648585, 0.0010096279267935672, 0.006506094899769275,
  0.016886216399331133, 0.026176974245449364, 0.03348339048882249,
  0.04271809265189315, 0.0585936634471101, 0.09374999971976443,
  0.2499999999998883,
];
