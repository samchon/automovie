import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import type { IMeasureSource } from "../motion-measuring/IMeasureSource";
import { boundNumber } from "../motion-measuring/boundNumber";
import { carryingTimes } from "../motion-measuring/carryingTimes";
import type { IPairMeeting } from "./IPairMeeting";
import { askMeasures } from "./askMeasures";
import { groupBodies } from "./groupBodies";

/**
 * Find when a meeting happens whose outcome the author stated: a passage, or a touch with its
 * own rebound, its own friction or its own share of the movement.
 */
export function findStatedMeetings(
  context: IMeasureContext,
  meetings: readonly IPairMeeting[],
  passages?: ReadonlyMap<number, readonly IStatedMeeting[]>,
  prepared?: { readonly meeting: IPairMeeting; readonly source: IMeasureSource },
): readonly IStatedMeeting[] {
  return meetings
    .filter(({ law }) => law.type === "pass" || (law.type === "solid" && [law.rebound, law.friction, law.moves].some((
      one,
    ) => one !== undefined)))
    .flatMap((meeting) => {
      const { a, b, interval, statement } = meeting;
      const known = passages?.get(statement);
      if (known) return known;
      const source = prepared?.meeting === meeting ? prepared.source : undefined;
      const measure = {
        reader: { type: "solids", a, b, inside: false, ...(source && { source }) },
        bounds: { least: null, most: boundNumber(0) },
        tolerance: null,
      } as const;
      // Equal answers can join across a handoff. Only the bodies carried
      // during each part of a met answer are exempt from the load checks.
      const met = askMeasures(context, null, [measure], interval, "right")
        .filter(({ outcome }) => outcome.type === "met");
      const result: IStatedMeeting[] = [];
      for (const answer of met) {
        const spans = a.carried || b.carried
          ? carryingTimes(context.motion, answer.interval)
          : [{ ...answer.interval, second: answer.interval.start }];
        for (const { start, end, second } of spans) {
          const bodies = new Set([a, b].flatMap((set) => [...groupBodies(context, set, second, "right")]));
          const last = result.at(-1);
          if (last && last.interval.end === start && last.bodies.size === bodies.size &&
            [...bodies].every((body) => last.bodies.has(body)))
            result[result.length - 1] = { interval: { start: last.interval.start, end }, bodies: last.bodies };
          else result.push({ interval: { start, end }, bodies });
        }
      }
      return result;
    });
}

/** Seconds in which two groups are in each other as the author stated it. */
interface IStatedMeeting {
  readonly interval: IAutoMovieMotionInterval;

  /** Numbers of all bodies of both groups. */
  readonly bodies: ReadonlySet<number>;
}
