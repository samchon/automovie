import {
  IAutoMovieFormationMotion,
  IAutoMovieFormationSlotMotion,
} from "@automovie/interface";

import { FORMATION_OVERLAP_SAMPLE_LIMIT } from "./FORMATION_OVERLAP_SAMPLE_LIMIT";

/**
 * Keep zero and every cue endpoint, then distribute remaining16-sample budget
 * evenly among gaps.
 *
 * Authored endpoints retain precedence over interior density.
 *
 * More than16 distinct endpoints exceed the nominal budget; brief interior
 * overlaps can be missed.
 *
 * Sorted unique seconds and endpoint preservation are documented.
 *
 * E endpoints cost O(E log E) sorting, with at most the endpoint population
 * plus budgeted interiors.
 *
 * One set deduplicates unit/member cue endpoints within the request.
 *
 * Only a fresh scalar array escapes; no cue history or playback task is
 * retained.
 */
export function formationOverlapSampleTimes(
  cues: readonly IAutoMovieFormationMotion[],
  slotCues: readonly IAutoMovieFormationSlotMotion[],
): number[] {
  const ends: number[] = [
    ...new Set([
      0,
      ...cues.flatMap((cue: IAutoMovieFormationMotion): number[] => [
        cue.start,
        cue.end,
      ]),
      ...slotCues.flatMap((cue: IAutoMovieFormationSlotMotion): number[] => [
        cue.start,
        cue.end,
      ]),
    ]),
  ].sort((left: number, right: number): number => left - right);
  const gaps: number = Math.max(1, ends.length - 1);
  const inside: number = Math.max(
    0,
    Math.floor((FORMATION_OVERLAP_SAMPLE_LIMIT - ends.length) / gaps),
  );
  return [
    ...new Set(
      ends.flatMap((time: number, index: number): number[] => {
        const next: number = ends[index + 1];
        return next === undefined
          ? [time]
          : [
              time,
              ...Array.from(
                { length: inside },
                (_: unknown, step: number): number =>
                  time + ((next - time) * (step + 1)) / (inside + 1),
              ),
            ];
      }),
    ),
  ];
}
