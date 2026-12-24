import type { IAutoMovieMotionInterval, IAutoMovieStagingReportPair } from "@automovie/interface";

import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { existenceEdges } from "../motion-measuring/existenceEdges";
import type { IAskedPair } from "./IAskedPair";
import type { IPairFinding } from "./IPairFinding";
import type { IPairMeeting } from "./IPairMeeting";
import type { IRigRule } from "./IRigRule";
import type { ISolidUnit } from "./ISolidUnit";
import type { ITouch } from "./ITouch";
import { boundLinks } from "./boundLinks";
import { findMeetings } from "./findMeetings";
import { findPassages } from "./findPassages";
import { findRigRules } from "./findRigRules";
import { findTouches } from "./findTouches";
import { groupBodies } from "./groupBodies";
import { joinPairs } from "./joinPairs";
import { listedGap } from "./listedGap";
import { movesLink } from "./movesLink";
import { pairLaw } from "./pairLaw";
import { placeUnits } from "./placeUnits";
import { provePairs } from "./provePairs";
import { splitSolids } from "./splitSolids";

/**
 * Tell which bodies came too near to each other, which came near, which could not be decided
 * and of which nobody looked at the distance.
 *
 * Every two bodies that exist at one time are a pair, and each body with itself. Two that both
 * never move are left out, because nothing in the staging changes them. What a pair has to
 * keep changes with time, so the time is cut wherever that can change, and each part is proven
 * for itself.
 */
export function reportPairs(context: IMeasureContext): readonly IAutoMovieStagingReportPair[] {
  const { motion, staging } = context;
  const { time } = staging.staging.tolerance;
  const meetings: readonly IPairMeeting[] = findMeetings(context);
  const touches: readonly ITouch[] = findTouches(context, meetings);
  const known: Map<string, readonly IRigRule[]> = new Map();
  const rigs: readonly (readonly IRigRule[])[] = staging.bodies.map(({ rig }) => {
    const rules: readonly IRigRule[] = known.get(rig.digest) ?? findRigRules(rig);
    known.set(rig.digest, rules);
    return rules;
  });
  const all: readonly ISolidUnit[] = staging.bodies.flatMap(({ rig }, body) => {
    const sets = meetings.flatMap(({ a, b }) => [...a.parts, ...b.parts]).filter((part) => part.body === body).map(({ solids }) => [...solids]);
    const rules = rigs[body]!.flatMap(({ a, b }) => [a.solids, b.solids]);
    return splitSolids(body, rig, [...sets, ...rules].filter(({ length }) => length > 0));
  });
  const moves: readonly boolean[] = motion.bodies.map(({ rig }, body) => rig.links.some((_, link) => movesLink(motion, body, link)));

  const findings: readonly IPairFinding[] = cutTimes(context, meetings, touches).flatMap((interval) => {
    const middle: number = interval.start + (interval.end - interval.start) / 2;
    const isNow = ({ start, end }: IAutoMovieMotionInterval): boolean => start <= middle && middle <= end;
    const present: readonly number[] = [...motion.bodies.keys()].filter((body) => motion.bodies[body]!.exists.some(isNow));
    const units: readonly ISolidUnit[] = all.filter(({ body }) => present.includes(body));
    const rules = {
      staging, rigs,
      touches: touches.filter((one) => isNow(one.interval)),
      meetings: meetings.filter((one) => isNow(one.interval)).map((one) => ({
        ...one, bodiesA: groupBodies(context, one.a, middle, "right"), bodiesB: groupBodies(context, one.b, middle, "right"),
      })),
    };
    const untested = (a: number, b: number, part: string | null, missing: string): IPairFinding => ({
      a, b, statement: -1, part, interval, least: null, worst: null, outcome: { type: "untested", missing },
    });
    const missing: IPairFinding[] = [];
    for (const [index, a] of present.entries())
      for (const b of present.slice(index + 1)) {
        const empty: number | undefined = [a, b].find((body) => !units.some((unit) => unit.body === body));
        if (empty !== undefined && (moves[a] || moves[b])) missing.push(untested(a, b, null, `solids of ${staging.bodies[empty]!.id}`));
      }

    const distance = boundLinks(motion, present, interval);
    const asked: IAskedPair[] = [];
    // The units stand in the order of the bodies, so the first one of a pair is of the lower body.
    for (const [a, one] of units.entries())
      for (const [step, other] of units.slice(a + 1).entries()) {
        if (!moves[one.body] && !moves[other.body]) continue;
        const law = pairLaw(rules, one, other);
        if (typeof law === "string") missing.push(untested(one.body, other.body, null, law));
        else if (law && (law.type === "inside" || distance(one.body, one.link, other.body, other.link) <= listedGap(law)))
          asked.push({ a, b: a + 1 + step, law });
      }
    if (asked.length === 0) return missing;
    const placed = placeUnits(motion, units, interval);
    const nameOf = ({ a, b }: IAskedPair): string | null => nameLinks(context, all, units[a]!, units[b]!);
    if (typeof placed === "string") return [...missing, ...asked.map((pair) => untested(units[pair.a]!.body, units[pair.b]!.body, nameOf(pair), placed))];
    return [
      ...missing,
      ...provePairs(placed, asked, interval, time).map(({ pair, ...found }): IPairFinding => ({
        a: units[pair.a]!.body, b: units[pair.b]!.body, statement: pair.law.statement,
        // What is only told is told once for both bodies. What is wrong names its links.
        part: found.outcome.type === "met" ? null : nameOf(pair),
        ...found,
      })),
    ];
  });
  return joinPairs([...findings, ...findPassages(context, meetings)], time).map(({ a, b, interval, least, outcome, part, statement, worst }) => ({
    a: staging.bodies[a]!.id,
    b: staging.bodies[b]!.id,
    meeting: statement < 0 ? null : staging.statements[statement]!.address,
    least: least === null ? null : { value: least, unit: "m" },
    answer: { interval, part, outcome, worst },
  }));
}

/** The time of the motion, cut wherever what exists, what holds it or what a pair has to keep can change. */
function cutTimes({ motion }: IMeasureContext, meetings: readonly IPairMeeting[], touches: readonly ITouch[]): readonly IAutoMovieMotionInterval[] {
  const { start, end } = motion.interval;
  const edges = ({ interval }: { readonly interval: IAutoMovieMotionInterval }): readonly number[] => [interval.start, interval.end];
  const cuts: readonly number[] = [
    ...motion.bodies.flatMap((body) => [...existenceEdges(body), ...body.placements.flatMap(edges)]),
    ...meetings.flatMap(edges),
    ...touches.flatMap(edges),
    // What a body carries belongs to its group, and changes with the relations.
    ...(meetings.length > 0 ? motion.relations.flatMap(edges) : []),
  ];
  const inside: readonly number[] = [...new Set(cuts)].filter((cut) => cut > start && cut < end).sort((a, b) => a - b);
  const borders: readonly number[] = [start, ...inside, end];
  return borders.slice(1).map((to, index) => ({ start: borders[index]!, end: to }));
}

/** The ids of both links, or `null` where each body has solids on one link alone. */
function nameLinks({ staging }: IMeasureContext, all: readonly ISolidUnit[], a: ISolidUnit, b: ISolidUnit): string | null {
  const isSingle = ({ body, link }: ISolidUnit): boolean => all.every((unit) => unit.body !== body || unit.link === link);
  if (isSingle(a) && isSingle(b)) return null;
  const nameOf = ({ body, link }: ISolidUnit): string => staging.bodies[body]!.rig.links[link]!.id;
  return `${nameOf(a)} and ${nameOf(b)}`;
}
