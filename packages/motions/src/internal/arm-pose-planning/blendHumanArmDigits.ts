import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { HUMAN_ARM_PLAYED_BONES } from "../arm-contact-playback/HUMAN_ARM_PLAYED_BONES";

/**
 * A reach already supplies the fraction between entry and the current hand.
 * Blend the two live endpoints directly, like ozz-animation 744eb9d9,
 * sampling_job.cc Interpolates. Keep playback's one-sided joint rule.
 */
export function blendHumanArmDigits(
  entry: IAutoMovieMotionHumanPosture["joints"],
  hand: IAutoMovieMotionHumanPosture["joints"],
  u: number,
): IAutoMovieMotionHumanPosture["joints"] {
  if (entry === hand || u <= 0) return entry;
  if (u >= 1) return hand;
  const out: IAutoMovieMotionHumanPosture["joints"] = {};
  for (const bone of HUMAN_ARM_PLAYED_BONES) {
    const first: readonly [number, number, number] | undefined = entry[bone];
    const last: readonly [number, number, number] | undefined = hand[bone];
    const from: readonly [number, number, number] | undefined = first ?? last;
    if (from === undefined) continue;
    const to: readonly [number, number, number] = last ?? from;
    out[bone] = [
      from[0] + (to[0] - from[0]) * u,
      from[1] + (to[1] - from[1]) * u,
      from[2] + (to[2] - from[2]) * u,
    ];
  }
  return out;
}
