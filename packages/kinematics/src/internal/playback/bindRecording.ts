import type {
  IAutoMovieCompilerMotion as Motion,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { Rigs } from "../performance/retainedRigs";
import { bindTracks } from "./bindTracks";

/** Bind a verified recording in publication order, including repeated performers. */
export function bindRecording(
  data: Pick<Motion.IDecoded, "tracks" | "effects">,
  rigs?: Rigs,
): (sample: Reader.ISample, second: number) => Reader.ISample {
  const groups: Motion.ITrack[][] = [];
  for (const track of data.tracks) {
    if (track.joint === "root") groups.push([]);
    groups[groups.length - 1]!.push(track);
  }
  const playback: ReturnType<typeof bindTracks>[] = groups.map((rows) =>
    bindTracks(rows, rigs?.get(rows[0]!.performer)),
  );
  return (sample, second) => {
    // Replay verifies that every joint and effect uses the same sorted schedule.
    // Effects also supply the clock when the recording has no performers.
    let key: number = 0;
    let high: number = data.effects.length - 1;
    while (key < high) {
      const mid: number = (key + high + 1) >>> 1;
      if (data.effects[mid]!.filmSecond <= second) key = mid;
      else high = mid - 1;
    }
    const row: Motion.IEffects = data.effects[key]!;
    const start: number = row.filmSecond;
    const blend: number | null = second === start || key === data.effects.length - 1
      ? null
      : (second - start) / (data.effects[key + 1]!.filmSecond - start);
    const performers: Reader.ISubject[] = new Array(sample.performers.length);
    for (let i = 0; i < sample.performers.length; ++i)
      performers[i] = playback[i]!(sample.performers[i]!, key, blend);
    return {
      ...sample,
      effects: second === start
        ? row.samples.length
          ? structuredClone(row.samples)
          : []
        : sample.effects,
      performers,
    };
  };
}
