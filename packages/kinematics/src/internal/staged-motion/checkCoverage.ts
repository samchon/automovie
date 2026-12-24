import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedBody,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { AutoMovieKinematicsHolderReading } from "../../services/AutoMovieKinematicsHolderReading";
import type { ReportFinding } from "./ReportFinding";
import { overlaps } from "./overlaps";

/**
 * Test that the entries of one body follow each other over the time in which it exists,
 * and that each states a root in the frame that its phase asks for.
 *
 * The seconds are compared to the last bit, because both sides come from one schedule.
 *
 * @param last Second at which the motion ends.
 * @param entries The entries of the body, by their begin.
 * @param held Who holds each body in each phase.
 */
export function checkCoverage(
  staging: IAutoMovieResolvedStaging,
  schedule: IAutoMovieResolvedSchedule,
  last: number,
  number: number,
  exists: IAutoMovieMotionInterval | null,
  entries: readonly IAutoMovieResolvedPieces[],
  held: readonly AutoMovieKinematicsHolderReading.IHeld[],
  report: ReportFinding,
): void {
  const { id, rig }: IAutoMovieResolvedBody = staging.bodies[number]!;
  const segments: readonly (string | number)[] = ["bodies", number];
  const missing = (start: number, end: number, what: string): void => report({
    kind: "missing", segments, value: [start, end], expected: `Curves of ${what} of ${id} from ${start} to ${end} s`,
    reason: `Nothing states ${what} of ${id} from ${start} to ${end} s.`, fix: "Lay its movement over all the time in which it exists.",
  });
  const twice = (start: number, end: number, what: string): void => report({
    kind: "conflict", segments, value: [start, end], expected: `One movement of ${id} at each second in which it exists`,
    reason: `${what} of ${id} from ${start} to ${end} s.`, fix: "End one movement where the next one begins.",
  });
  if (!exists) {
    for (const { interval } of entries) twice(interval.start, interval.end, "A movement is stated outside the existence");
    return;
  }
  let reached: number = exists.start;
  entries.forEach(({ interval, holder, place, attitude, coordinates, still }, index) => {
    if (interval.start > reached) missing(reached, interval.start, "the movement");
    else if (interval.start !== reached) twice(interval.start, Math.min(reached, interval.end), index ? "Two movements are stated" : "A movement is stated before the existence");
    reached = interval.end;
    if (!place) missing(interval.start, interval.end, "the place of the root");
    if (!attitude) missing(interval.start, interval.end, "the attitude of the root");
    if (coordinates.length !== rig.coordinates.length || still.length !== rig.coordinates.length)
      missing(interval.start, interval.end, `each of the ${rig.coordinates.length} coordinates`);
    const other = held.find((one) => {
      const { start, end } = schedule.phases[one.phase]!.interval;
      return one.body === number && one.holder !== holder && overlaps({ start, end: Math.min(end, last) }, interval);
    });
    if (other) {
      const name = (relation: number): string => (relation < 0 ? "the world" : `the relation ${staging.statements[relation]?.address.path.join("/") ?? relation}`);
      report({
        kind: "conflict", segments, value: [holder, other.holder], expected: `A root in the frame of ${name(other.holder)}`,
        reason: `The root of ${id} is stated in the frame of ${name(holder)} at ${interval.start} s, where ${name(other.holder)} places it.`,
        fix: "State the root in the frame of the holder of its phase.",
      });
    }
  });
  if (!entries.length || exists.end > reached) missing(reached, exists.end, "the movement");
  else if (exists.end !== reached) twice(exists.end, reached, "A movement is stated behind the existence");
}
