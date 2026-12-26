import type { IAutoMovieMotionInterval, IAutoMovieResolvedSet } from "@automovie/interface";

import { answerMiss } from "../condition-judging/answerMiss";
import { costMeasure } from "../condition-judging/costMeasure";
import { judgeSource } from "../condition-judging/judgeSource";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import type { IMeasureReader } from "../motion-measuring/IMeasureReader";
import { boundNumber } from "../motion-measuring/boundNumber";
import { sourceSolids } from "../motion-measuring/sourceSolids";
import type { IPairFinding } from "./IPairFinding";
import type { IPairMeeting } from "./IPairMeeting";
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
      const resolution = distance / 4;
      const source = sourceSolids(context, reader.a, reader.b, reader.inside, interval);
      const isTurned: boolean = one.body > other.body;
      const pair = { a: isTurned ? other.body : one.body, b: isTurned ? one.body : other.body, statement, part: null };
      const least = (
        during: typeof interval,
      ): Pick<IPairFinding, "interval" | "least" | "worst" | "outcome"> => {
        const found = leastValue(source, during, resolution, time);
        return typeof found === "string"
          ? { interval: during, least: null, worst: null, outcome: { type: "untested", missing: found } }
          : { interval: during, least: found.value, worst: found.second, outcome: { type: "met", remains: { value: 0, unit: "m" }, by: found.by } };
      };
      // The bound lies one tolerance below 0, so that only an overlap counts and no mere nearness.
      const leaf = judgeSource({
        source, question: { least: null, most: boundNumber(-distance), tolerance: distance },
        resolution, measure: 0, side: "right", time, cost: costMeasure(reader), follows: false,
      });
      // Only the runs of overlap matter. The worst miss of this bound would be
      // the greatest separation, whereas the report asks for the least one.
      const within: IAutoMovieMotionInterval[] = [];
      for (const part of leaf.ask(interval)) {
        if (part.missing !== null || answerMiss(part.miss) !== true) continue;
        const last = within.at(-1);
        if (last?.end === part.interval.start)
          within[within.length - 1] = { start: last.start, end: part.interval.end };
        else within.push(part.interval);
      }
      if (within.length > 0)
        return within.map((during) => ({ ...pair, ...least(during) }));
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
