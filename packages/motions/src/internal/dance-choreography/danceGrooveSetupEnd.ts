import type { IBeats } from "./IBeats";

/** At a cue on the entry instant, use the next half-beat to establish the groove. */
export function danceGrooveSetupEnd(beats: IBeats): number {
  const first: number = beats.at(1);
  return first > 0 ? first : beats.at(1.5);
}
