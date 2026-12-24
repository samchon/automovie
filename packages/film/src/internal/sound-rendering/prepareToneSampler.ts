import type { IAutoMovieRandom } from "@automovie/interface";

import type { IEventTone } from "../contact-foley/IEventTone";
import { seededNoise } from "./seededNoise";

/** Prepare the samples of a tone that falls by five time constants over its length. */
export function prepareToneSampler(
  tone: IEventTone,
  length: number,
  sampleRate: number,
  stream: IAutoMovieRandom,
): (index: number) => number {
  const last: number = Math.max(1, length - 1);
  return (index: number): number => {
    const share: number = index / last;
    return tone.sample(index / sampleRate, share, seededNoise(stream, index)) *
      Math.exp(-5 * share);
  };
}
