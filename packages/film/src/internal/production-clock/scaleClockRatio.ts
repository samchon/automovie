import { roundProductionGridTick } from "./roundProductionGridTick";

/**
 * Divide a non-negative integer numerator by a positive denominator with
 * exact-integer arithmetic, returning null if the rounded result exceeds the
 * safe integer range.
 */
export function scaleClockRatio(
  numerator: bigint,
  denominator: bigint,
  rounding: "floor" | "ceiling" | "nearest" | "exact",
): number | null {
  if (rounding === "exact" && numerator % denominator !== 0n) return null;
  const ticks: bigint =
    rounding === "nearest"
      ? roundProductionGridTick(numerator, denominator)
      : rounding === "ceiling"
        ? (numerator + denominator - 1n) / denominator
        : numerator / denominator;
  return ticks <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(ticks) : null;
}
