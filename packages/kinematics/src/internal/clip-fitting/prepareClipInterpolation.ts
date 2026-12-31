/** One Hermite basis for every component requested at the same instant. */
export function prepareClipInterpolation(
  seconds: number,
  at: number,
): (a: number, left: number, b: number, right: number) => number {
  if (seconds === 0) return (a) => a;
  const u = at / seconds;
  const u2 = u * u;
  const u3 = u2 * u;
  const h00 = 2 * u3 - 3 * u2 + 1;
  const h10 = (u3 - 2 * u2 + u) * seconds;
  const h01 = -2 * u3 + 3 * u2;
  const h11 = (u3 - u2) * seconds;
  return (a, left, b, right) => h00 * a + h10 * left + h01 * b + h11 * right;
}
