import type { IAutoMovieProductionSoundEvent } from "@automovie/interface";

import { EVENT_TONES } from "./EVENT_TONES";
import { productionContactVoice } from "./productionContactVoice";
import { sampleProductionContactTone } from "./sampleProductionContactTone";

/** Unit level of an event's tone at one second, a share of its length, with one noise value. */
export function soundEventTone(
  kind: IAutoMovieProductionSoundEvent["kind"],
  t: number,
  normalized: number,
  noise: number,
): number {
  return kind === "contact"
    ? sampleProductionContactTone(
        productionContactVoice(undefined, Infinity),
        t,
        noise,
      )
    : EVENT_TONES[kind].sample(t, normalized, noise);
}
