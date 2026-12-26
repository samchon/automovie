/**
 * Find the boundary of a yes-or-no condition between two arguments by
 * bisection.
 *
 * `holds` is true at `low` and false at `high`. Neither end is read, and `low`
 * may lie on either side of `high`. For the sign of a continuous function,
 * `bracketedRoot` needs fewer reads; this suits a condition with no value to
 * interpolate or one that jumps. A `tolerance` finer than the binary64 spacing
 * at the boundary stops at two adjacent values. For exactly `n` halvings, ask
 * for the first width times `2 ** (0.5 - n)`: a width rounded at `2 ** -n`
 * itself may cost one more. Returns the `end` side of the final bracket, or its
 * middle, and throws for a nonpositive tolerance.
 */
export function bracketedBisection(
  holds: (x: number) => boolean,
  low: number,
  high: number,
  tolerance: number,
  end: "lower" | "middle" | "upper" = "upper",
): number {
  if (!(tolerance > 0))
    throw new Error("A bracketed bisection needs a positive tolerance");
  let lo: number = low;
  let hi: number = high;
  while (Math.abs(hi - lo) > tolerance) {
    // Ends past half the largest double overflow their sum; halving each
    // first keeps that midpoint finite.
    const mid: number =
      Math.abs(lo) > Number.MAX_VALUE / 2 ||
      Math.abs(hi) > Number.MAX_VALUE / 2
        ? lo / 2 + hi / 2
        : (lo + hi) / 2;

    // Adjacent ends have no double between them: the midpoint rounds onto
    // one, and keeping it would repeat the same bracket forever.
    if (mid <= Math.min(lo, hi) || mid >= Math.max(lo, hi)) break;
    if (holds(mid)) lo = mid;
    else hi = mid;
  }
  return end === "lower" ? lo : end === "upper" ? hi : lo / 2 + hi / 2;
}
