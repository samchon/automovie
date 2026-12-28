import type {
  IAutoMovieProductionFrameRate,
  IAutoMovieProductionSoundPlan,
} from "@automovie/interface";

import { resolveProductionFrameRate } from "../production-clock/resolveProductionFrameRate";
import { roundProductionGridTick } from "../production-clock/roundProductionGridTick";
import type { ISoundSampleClock } from "./ISoundSampleClock";

/**
 * Prepare the fixed rational sample clock for every consumer of a sound plan.
 */
export function prepareSoundSampleClock(
  plan: Pick<IAutoMovieProductionSoundPlan, "sampleRate" | "fps" | "frameRate">,
): ISoundSampleClock {
  const frameRate: IAutoMovieProductionFrameRate = resolveProductionFrameRate(
    plan,
  );
  const sampleRate: number = plan.sampleRate;
  if (sampleRate <= 0)
    throw new Error(`Destination clock ${sampleRate} must be a positive safe integer.`);
  const numerator: bigint = BigInt(frameRate.denominator) * BigInt(sampleRate);
  const denominator: bigint = BigInt(frameRate.numerator);
  const maximumTick: bigint = BigInt(Number.MAX_SAFE_INTEGER);
  return {
    frameRate,
    numerator,
    denominator,
    at(frame: number): number {
      if (frame < 0)
        throw new Error(`Production frame boundary ${frame} must be a nonnegative safe integer.`);
      const tick: bigint = roundProductionGridTick(BigInt(frame) * numerator, denominator);
      if (tick > maximumTick)
        throw new Error(`Production frame boundary ${frame} exceeds the safe ${sampleRate}-tick destination clock.`);
      return Number(tick);
    },
  };
}
