import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";

import type { ILaunches } from "./ILaunches";
import type { ILaunched } from "./ILaunched";

/** Collect a prop's placed launches through a second, in time order, with the sweep's film end. */
export function collectLaunches(
  self: IAutoMovieMotionHumanPerformanceState,
  subject: string,
  through: number,
): ILaunches {
  const launches: ILaunched[] = [];
  let filmEnd: number = self.resolving ? 0 : self.schedule.end;
  for (const person of self.people)
    for (const segment of [...person.segments, ...person.overlays]) {
      if (self.resolving) filmEnd = Math.max(filmEnd, segment.end);
      for (const launch of segment.motion.launches) {
        if (launch.prop !== subject) continue;
        const time: number = segment.offset + launch.time;
        if (
          time < segment.entryTime - 1e-9 ||
          time > segment.end + 1e-9 ||
          time > through
        )
          continue;
        launches.push({
          time,
          source: { ...segment, subject: person.performer.subject },
          launch,
        });
      }
    }

  // A catch can read the flight after the thrower's own action ends. An
  // unbounded final sweep instead uses the completed schedule's horizon.
  if (through < Infinity)
    filmEnd = self.resolving ? through : Math.min(filmEnd, through);
  launches.sort((a: ILaunched, b: ILaunched): number => a.time - b.time);
  return { launches, filmEnd };
}
