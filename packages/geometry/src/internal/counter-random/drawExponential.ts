/** Inverse-CDF exponential draw `-ln(1 - u) / rate` for uniform `u in [0, 1)` and `rate > 0`. */
export function drawExponential(u: number, rate: number = 1): number {
  const oneMinusU: number = 1 - u;
  const safe: number = oneMinusU > Number.MIN_VALUE
    ? oneMinusU
    : Number.MIN_VALUE;
  return -Math.log(safe) / rate;
}
