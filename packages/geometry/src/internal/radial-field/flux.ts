/*
 * Radial divergence primitive inside the support, for `t = s / radius2`:
 * `(q0^n - (q0 - t)^n) / (2 n t)` with `n = power + 1`, written as the sum that
 * needs no division by `t`.
 */
export function flux(
  s: number,
  q0: number,
  radius2: number,
  power: number,
): number {
  const rest: number = q0 - s / radius2;
  let sum: number = 0;
  let head: number = 1;
  for (let i: number = 0; i <= power; i++) {
    sum = sum * rest + head;
    head *= q0;
  }
  return sum / (2 * (power + 1));
}
