import { roundProductionGridTick } from "./roundProductionGridTick";

// GStreamer 46ac40e2df22 subprojects/gstreamer/gst/gstutils.c:615–720
// and tests/check/gst/gstutils.c:880–909. Preserve the full product and
// reject overflow instead of saturating. Inputs are nonnegative over positive.
/**
 * @reference [GStreamer](https://github.com/GStreamer/gstreamer): the scaling of a
 * clock, its principle alone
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
