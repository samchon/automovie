import type { IAutoMovieProductionSoundEvent } from "@automovie/interface";

import type { ISoundSampleClock } from "./ISoundSampleClock";

/** The sample at which an event is first heard: its emission, or its arrival under a declared propagation. */
export function eventStartSample(
  { frame, propagation }: Pick<IAutoMovieProductionSoundEvent, "frame" | "propagation">,
  sampleRate: number,
  sampleAtFrame: ISoundSampleClock["at"],
): number {
  return propagation === undefined
    ? sampleAtFrame(frame)
    : Math.round(propagation.arrivalTimeSeconds * sampleRate);
}
