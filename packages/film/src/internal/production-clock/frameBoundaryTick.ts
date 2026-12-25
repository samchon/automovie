// For the integral step already admitted by the decoded media clock.
// GStreamer 46ac40e2df22 gst/gstutils.c:615–670. A rounded product outside
// the safe integer range cannot identify one output tick.
/**
 * @reference [GStreamer](https://github.com/GStreamer/gstreamer): the scaling of a
 * clock, its principle alone
 */
export function frameBoundaryTick(frame: number, step: number): number | null {
  if (
    !Number.isSafeInteger(frame) || frame < 0 ||
    !Number.isSafeInteger(step) || step <= 0
  ) return null;
  const ticks: number = frame * step;
  return Number.isSafeInteger(ticks) ? ticks : null;
}
