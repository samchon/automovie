import { AutoMovieEngineAffordanceArticulation } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanRefusal,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { readHumanPerformanceInstant } from "../performance-layers/readHumanPerformanceInstant";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import { prepareReadPreparedScalar } from "../prepared-track-sampling/prepareReadPreparedScalar";

/** Collect a prop's placed action and authored writers in start order. */
export function collectHumanObjectWriters(
  self: IHumanPerformanceState,
  prop: IAutoMovieMotionHumanProp,
  refuseTrack?: (error: IAutoMovieMotionHumanRefusal) => void,
): IAutoMovieMotionHumanPerformanceState.IWriter[] {
  const out: IAutoMovieMotionHumanPerformanceState.IWriter[] = [];
  for (const person of self.people)
    for (const segment of [...person.segments, ...person.overlays])
      for (const drive of segment.motion.drives) {
        if (drive.prop !== prop.subject) continue;
        const start: number = Math.max(
          segment.entryTime,
          segment.offset + drive.travel.times[0]!,
        );
        const end: number = Math.min(
          segment.end,
          segment.offset + drive.travel.times.at(-1)!,
        );
        if (end < start) continue;
        const travel: (t: number) => number = prepareReadPreparedScalar(
          drive.travel,
        );
        out.push({
          articulation: drive.articulation,
          leader:
            AutoMovieEngineAffordanceArticulation.leader(
              prop.affordances ?? [],
              drive.articulation,
            ) ?? drive.articulation,
          start: start,
          end: end,
          travel: (t: number): number => travel(t - segment.offset),
          source: { ...segment, subject: person.performer.subject },
        });
      }
  for (const track of prop.tracks ?? []) {
    let start: number;
    try {
      start = readHumanPerformanceInstant(self, track.start);
    } catch (error) {
      if (!(error instanceof AutoMovieMotionHumanRefusal) || refuseTrack === undefined) throw error;
      refuseTrack(error);
      continue;
    }
    out.push({
      articulation: track.articulation,
      leader:
        AutoMovieEngineAffordanceArticulation.leader(
          prop.affordances ?? [],
          track.articulation,
        ) ?? track.articulation,
      start: start,
      end: start + (track.duration ?? Infinity),
      travel: (t: number): number => track.travel(t - start),
    });
  }
  out.sort(
    (
      a: IAutoMovieMotionHumanPerformanceState.IWriter,
      b: IAutoMovieMotionHumanPerformanceState.IWriter,
    ): number => a.start - b.start,
  );
  return out;
}
