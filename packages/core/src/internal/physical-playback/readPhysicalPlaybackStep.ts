/**
 * A cached instant is named by step/rate. Reversing that division can land
 * one float beside the integer and must still read the stored record.
 */
export function readPhysicalPlaybackStep(
  t: number,
  rate: number,
  end: number,
): number {
  const clock: number = t * rate;
  const step: number = Math.round(clock);
  return t === end || t === step / rate ? step : clock;
}
