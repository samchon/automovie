/**
 * Descending root of `h + v t - g t² / 2` for a ballistic particle starting at height `y` with
 * vertical velocity `speed`, floor height `floor`, and downward acceleration `gravity >= 0`.
 *
 * Uses the conjugate form for downward motion to avoid catastrophic cancellation and scales
 * coefficients together when `y - floor` or `speed²` overflows or underflows.
 */
export function effectLandingTime(
  y: number,
  speed: number,
  floor: number,
  gravity: number,
): number {
  if (y < floor) return 0;
  let height: number = y - floor;
  // Scale the coefficients together if the height difference overflows.
  if (height === Infinity) {
    height = y / 2 - floor / 2;
    speed /= 2;
    gravity /= 2;
  }
  if (gravity === 0) return speed < 0 ? height / -speed : Infinity;
  if (height === 0 && speed <= 0) return 0;
  const square: number = speed * speed + 2 * (gravity * height);
  // Scale by a speed when the squared speed overflows or underflows.
  if (square === Infinity || square === 0) {
    const fall: number = Math.sqrt(gravity) * Math.sqrt(height);
    const scale: number = Math.max(Math.abs(speed), fall);
    const vertical: number = speed / scale;
    const drop: number = fall / scale;
    const root: number = Math.sqrt(vertical * vertical + 2 * drop * drop);
    return speed < 0
      ? (height / scale) / ((root - vertical) / 2)
      : (scale / gravity) * (vertical + root);
  }
  const root: number = Math.sqrt(square);
  return speed < 0 ? height / ((root - speed) / 2) : (speed + root) / gravity;
}
