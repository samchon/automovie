import { AutoMovieEngineMath } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import { isPosture } from "../../part-composition/compose-human-segment/isPosture";

/**
 * The distinct film seconds a settled direct action can hold across its span:
 * a certified still-window opening, a post-action end hold, and the segment's
 * post-end hold before a later gap or past the film's end.
 */
export function readDirectHeldInstants(
  segment: IAutoMovieMotionHumanSegment,
  holdsPastEnd: boolean,
): readonly number[] {
  const { offset: start, entryTime, end, composed, motion } = segment;
  const { representative } = composed;
  const instants: number[] = [];
  function add(time: number): void {
    if (!instants.some((prior: number): boolean => Object.is(prior, time)))
      instants.push(time);
  }
  function least(target: number): number {
    let time: number = start + target;
    while (time - start < target)
      time += Number.EPSILON * Math.max(1, Math.abs(time));
    return time;
  }
  if (entryTime < end) {
    const probe: number = Math.min(
      end,
      AutoMovieEngineMath.adjacentFloat64(entryTime, true),
    );
    if (probe > entryTime && Object.is(representative(probe), entryTime))
      add(entryTime);
  }
  const posture: IAutoMovieMotionHumanPreparedPosture | undefined =
    motion.tracks.find(isPosture);
  if (posture?.still !== undefined) {
    const opened: number = least(posture.still.start);
    if (opened >= entryTime && opened < end) {
      const probe: number = Math.min(
        end,
        AutoMovieEngineMath.adjacentFloat64(opened, true),
      );
      if (probe > opened && Object.is(representative(probe), opened))
        add(opened);
    }
  }
  const ended: number = least(motion.end);
  if (ended >= entryTime && ended < end) {
    const probe: number = Math.min(
      end,
      AutoMovieEngineMath.adjacentFloat64(ended, true),
    );
    if (probe > ended && Object.is(representative(probe), ended))
      add(ended);
  }
  if (holdsPastEnd) add(Math.max(representative(end), entryTime));
  return instants;
}
