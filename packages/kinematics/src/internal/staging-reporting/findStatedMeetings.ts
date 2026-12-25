import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { boundNumber } from "../motion-measuring/boundNumber";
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
): readonly IStatedMeeting[] {
  return meetings
    .filter(({ law }) => law.type === "pass" || (law.type === "solid" && [law.rebound, law.friction, law.moves].some((
      one,
    ) => one !== undefined)))
    .flatMap(({ a, b, interval }) => {
      const bodies: ReadonlySet<number> = new Set([a, b].flatMap((set) => [...groupBodies(context, set, interval.start, "right")]));
      const measure = { reader: { type: "solids", a, b, inside: false }, bounds: { least: null, most: boundNumber(0) }, tolerance: null } as const;
      return askMeasures(context, null, [measure], interval, "right")
        .filter(({ outcome }) => outcome.type === "met")
        .map((answer) => ({ interval: answer.interval, bodies }));
    });
}

/** Seconds in which two groups are in each other as the author stated it. */
interface IStatedMeeting {
  readonly interval: IAutoMovieMotionInterval;

  /** Numbers of all bodies of both groups. */
  readonly bodies: ReadonlySet<number>;
}
