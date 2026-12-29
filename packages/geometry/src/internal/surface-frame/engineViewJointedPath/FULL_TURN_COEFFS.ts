/**
 * Exact rational even-power series coefficients `(-1)^k / (2k)! * integral_0^1 (smoothstep(u) - 1/2)^(2k) du`
 * for `C(alpha) = integral_0^1 cos(alpha * (smoothstep(u) - 1/2)) du`.
 * Truncation error is `< 4e-16` for all `|alpha| <= 2 * pi`.
 */
export const FULL_TURN_COEFFS: readonly number[] = [
  1.0,
  -0.07088744588744589,
  0.0011817629609812271,
  -0.000008577678182675429,
  3.465627618773036e-8,
  -8.904322623830205e-11,
  1.581917765415915e-13,
  -2.0583535492258778e-16,
  2.0457250084385487e-19,
  -1.6034876429828178e-22,
  1.0165321616218491e-25,
  -5.319339157724482e-29,
  2.336521811077341e-32,
  -8.737300981827373e-36,
  2.8150600858957044e-39,
  -7.895621297497742e-43,
];
