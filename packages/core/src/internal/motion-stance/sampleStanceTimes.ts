import { prepareWindowSampleTimes } from "../keyframes/motion-sampling/prepareWindowSampleTimes";
import { DEFAULT_FRAME_RATE } from "../production-clock/DEFAULT_FRAME_RATE";

/**
 * Sample a stance or its root path on the same endpoint-inclusive clock.
 */
export function sampleStanceTimes(
  duration: number,
  sampleRate: number = DEFAULT_FRAME_RATE,
  boundaries?: readonly number[],
): number[] {
  const times: number[] = prepareWindowSampleTimes(0, duration, sampleRate);
  if (boundaries === undefined || boundaries.length === 0) return times;
  for (const time of boundaries)
    if (time < 0 || time > duration)
      throw new Error("support boundary must lie within the motion clock");
  return [...times, ...boundaries]
    .sort((a: number, b: number): number => a - b)
    .filter(
      (time, index, sorted): boolean =>
        index === 0 || time !== sorted[index - 1],
    );
}
