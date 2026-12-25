import type { IAutoMovieResolvedSet } from "@automovie/interface";

import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import type { IMeasureReader } from "../motion-measuring/IMeasureReader";
import { boundNumber } from "../motion-measuring/boundNumber";
import { sourceMeasure } from "../motion-measuring/sourceMeasure";
import type { IPairFinding } from "./IPairFinding";
import type { IPairMeeting } from "./IPairMeeting";
import { askMeasures } from "./askMeasures";
import { groupBodies } from "./groupBodies";
import { leastValue } from "./leastValue";

/**
 * Tell when two bodies are in each other because the author lets one go through the other, and
 * how deep.
 *
 * Two that the author named and that never overlap are told with their least distance, because
 * a wrong name could hide there. What they carry is told only where it overlaps.
 */
export function findPassages(
  context: IMeasureContext,
  meetings: readonly IPairMeeting[],
): readonly IPairFinding[] {
  const { distance, time } = context.staging.staging.tolerance;
  return meetings.filter(({ law }) => law.type === "pass").flatMap((
    { a, b, interval, statement },
  ) => {
    const [ones, others] = [a, b].map((set) => partSet(context, set, interval.start));
    return ones!.flatMap((one) => others!.flatMap((
      other,
    ): readonly IPairFinding[] => {
      if (one.body === other.body && ones!.length + others!.length > 2)
        return [];
      const reader: IMeasureReader = { type: "solids", a: one.set, b: other.set, inside: false };
      const isTurned: boolean = one.body > other.body;
      const pair = { a: isTurned ? other.body : one.body, b: isTurned ? one.body : other.body, statement, part: null };
      const least = (
        during: typeof interval,
      ): Pick<IPairFinding, "interval" | "least" | "worst" | "outcome"> => {
        const found = leastValue(sourceMeasure(context, reader, during, null, distance / 4)!, during, distance / 4, time);
        return typeof found === "string"
          ? { interval: during, least: null, worst: null, outcome: { type: "untested", missing: found } }
          : { interval: during, least: found.value, worst: found.second, outcome: { type: "met", remains: { value: 0, unit: "m" }, by: found.by } };
      };
      // The bound lies one tolerance below 0, so that only an overlap counts and no mere nearness.
      const bounds = { least: null, most: boundNumber(-distance) };
      const within = askMeasures(context, null, [{ reader, bounds, tolerance: distance }], interval, "right").filter((
        { outcome },
      ) => outcome.type === "met");
      if (within.length > 0)
        return within.map((answer) => ({ ...pair, ...least(answer.interval) }));
      return one.isNamed && other.isNamed ? [{ ...pair, ...least(interval) }] : [];
    }));
  });
}

/** Each body of a group with the solids that count, and whether the author named it. */
function partSet(
  context: IMeasureContext,
  set: IAutoMovieResolvedSet,
  second: number,
): readonly { readonly body: number; readonly isNamed: boolean; readonly set: IAutoMovieResolvedSet }[] {
  return [...groupBodies(context, set, second, "right")].map((body) => {
    const own = set.parts.find((part) => part.body === body);
    const links: Int32Array = Int32Array.from(
      context.motion.bodies[body]!.rig.links.keys(),
    );
    return {
      body,
      isNamed: own !== undefined,
      set: {
        parts: [own ?? { body, links, solids: new Int32Array(0) }],
        carried: false,
      },
    };
  });
}
