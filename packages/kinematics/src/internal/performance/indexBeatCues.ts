import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

/** Preserve the declared order so duplicate or reversed beats remain visible. */
export function indexBeatCues(cues: readonly Reader.ICue[]) {
  const events = new Map<string, { rows: Reader.ICue[]; last: number; ordered: boolean }>();
  for (const cue of cues) {
    const key = JSON.stringify([cue.track, cue.event]);
    const series = events.get(key);
    const time = cue.filmSecond;
    if (series) {
      series.rows.push(cue);
      series.ordered &&= time >= series.last;
      series.last = time;
    } else events.set(key, { rows: [cue], last: time, ordered: true });
  }
  return events;
}
