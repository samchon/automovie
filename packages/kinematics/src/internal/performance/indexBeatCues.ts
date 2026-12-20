import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

/** Preserve the declared order so duplicate or reversed beats remain visible. */
export function indexBeatCues(cues: readonly Reader.ICue[]): ReadonlyMap<string, readonly Reader.ICue[]> {
  const events = new Map<string, Reader.ICue[]>();
  for (const cue of cues) {
    const key = JSON.stringify([cue.track, cue.event]);
    const rows = events.get(key);
    if (rows) rows.push(cue);
    else events.set(key, [cue]);
  }
  return events;
}
