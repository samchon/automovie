import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedSet,
} from "@automovie/interface";

import { answerMiss } from "../condition-judging/answerMiss";
import { costMeasure } from "../condition-judging/costMeasure";
import { judgeSource } from "../condition-judging/judgeSource";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import type { IMeasureReader } from "../motion-measuring/IMeasureReader";
import { boundNumber } from "../motion-measuring/boundNumber";
import { carryingTimes } from "../motion-measuring/carryingTimes";
import { meterSource } from "../motion-measuring/meterSource";
import { sourceSolids } from "../motion-measuring/sourceSolids";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IPairFinding } from "./IPairFinding";
import type { IPairMeeting } from "./IPairMeeting";
import { findStatedMeetings } from "./findStatedMeetings";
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
  findings?: StagedFinding[],
  passages?: Map<number, ReturnType<typeof findStatedMeetings>>,
): readonly IPairFinding[] {
  const { distance, time } = context.staging.staging.tolerance;
  return meetings.filter(({ law }) => law.type === "pass").flatMap((meeting) => {
    const { a, b, interval, statement } = meeting;
    const spans = a.carried || b.carried
      ? carryingTimes(context.motion, interval)
      : [{ ...interval, second: interval.start }];
    // A named pair still has one minimum across an unrelated pickup.
    // An unnamed pair has no distance to report while nobody carries it.
    const runs = new Map<string, IRun[]>();
    for (const { start, end, second } of spans) {
      const ones = partSet(context, a, second);
      const others = partSet(context, b, second);
      for (const one of ones)
        for (const other of others) {
          if (one.body === other.body && ones.length + others.length > 2)
            continue;
          const key = `${one.body}:${other.body}`;
          const prior = runs.get(key);
          const last = prior?.at(-1);
          if (last && last.end === start) last.end = end;
          else {
            const run = { one, other, start, end };
            if (prior) prior.push(run);
            else runs.set(key, [run]);
          }
        }
    }
    return [...runs.values()].flat().flatMap((
      { one, other, start, end },
    ): readonly IPairFinding[] => {
      const interval = { start, end };
      const reader: IMeasureReader = { type: "solids", a: one.set, b: other.set, inside: false };
      const resolution = distance / 4;
      const source = meterSource(
        sourceSolids(context, reader.a, reader.b, reader.inside, interval),
        context.work,
      );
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
      const result = within.length > 0
        ? within.map((during) => ({ ...pair, ...least(during) }))
        : one.isNamed && other.isNamed ? [{ ...pair, ...least(interval) }] : [];
      if (findings && source.findings) findings.push(...source.findings());
      // A load exemption uses a different bound. Ask it after collecting
      // passage findings, while the identical sided samples are still live.
      // Only the resulting windows survive this pair.
      if (passages && !a.carried && !b.carried && a.parts.length === 1 && b.parts.length === 1 &&
          a.parts[0] === one.set.parts[0] && b.parts[0] === other.set.parts[0] &&
          start === meeting.interval.start && end === meeting.interval.end)
        passages.set(statement, findStatedMeetings(context, [meeting], undefined, { meeting, source }));
      return result;
    });
  });
}

/** One ordered pair while it belongs to the groups without interruption. */
interface IRun {
  readonly one: ReturnType<typeof partSet>[number];
  readonly other: ReturnType<typeof partSet>[number];
  readonly start: number;
  end: number;
}

/** Each body of a group with the solids that count, and whether the author named it. */
function partSet(
  context: IMeasureContext,
  set: IAutoMovieResolvedSet,
  second: number,
): readonly { readonly body: number; readonly isNamed: boolean; readonly set: IAutoMovieResolvedSet }[] {
  return [...groupBodies(context, set, second, "right")].map((body) => {
    const own = set.parts.find((part) => part.body === body);
    return {
      body,
      isNamed: own !== undefined,
      set: {
        parts: [own ?? {
          body, links: Int32Array.from(context.motion.bodies[body]!.rig.links.keys()), solids: new Int32Array(0),
        }],
        carried: false,
      },
    };
  });
}
