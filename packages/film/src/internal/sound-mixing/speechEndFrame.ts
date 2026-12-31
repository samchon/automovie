import { scaleClockRatio } from "../production-clock/scaleClockRatio";
import { prepareSoundSampleClock } from "../sound-rendering/prepareSoundSampleClock";
import type { ISoundFrameClock } from "./ISoundFrameClock";

export function speechEndFrame(
  clock: ISoundFrameClock,
  startFrame: number,
  samples: number,
  prepared?: ReturnType<typeof prepareSoundSampleClock>,
): number {
  if (!Number.isSafeInteger(samples) || samples <= 0)
    throw new Error(
      `A speech span needs a positive whole sample count, but the line has ${samples} samples.`,
    );
  const sampleClock = prepared ?? prepareSoundSampleClock(clock);
  const start: number = sampleClock.at(startFrame);
  // Half ticks round forward. The first boundary rounding to at least
  // target is therefore the first at or beyond target minus half a tick.
  const target: bigint = BigInt(start) + BigInt(samples);
  const frame: number | null = scaleClockRatio(
    (2n * target - 1n) * sampleClock.denominator,
    2n * sampleClock.numerator,
    "ceiling",
  );
  if (frame === null)
    throw new RangeError("The speech end exceeds the safe frame range.");
  return frame;
}
