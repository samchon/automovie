import type { IAutoMovieScheduleCue } from "@automovie/interface";

import { AutoMovieMotionHumanCue } from "../../perform/AutoMovieMotionHumanCue";

/** Read the claps of one fixed tempo up to the exclusive end. */
export function clapTimes(first: number, end: number, rate: number): number[] {
  if (first >= end) return [];
  const cues: IAutoMovieScheduleCue[] = AutoMovieMotionHumanCue.beats({
    start: first,
    bpm: rate * 60,
    count: Math.ceil((end - first) * rate),
  });
  const claps: number[] = [];
  for (const cue of cues)
    if (cue.name === "beat" && cue.time < end) claps.push(cue.time);
  return claps;
}
