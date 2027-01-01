import type { IAutoMovieMotionInterval, IAutoMovieWorkObserver } from "@automovie/interface";
import {
  AutoMoviePhysicsClearance,
  type AutoMoviePhysicsClearanceProof,
} from "@automovie/physics";

import { distinctFindings } from "../finding-placing/distinctFindings";
import { findingsOf } from "../finding-placing/findingsOf";
import { withPoseScratch } from "../pose-solve/withPoseScratch";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IAskedPair } from "../staging-reporting/IAskedPair";
import type { IPlacedUnits } from "../staging-reporting/IPlacedUnits";
import type { IPairBreach } from "./IPairBreach";
import type { IProvenPair } from "./IProvenPair";

/**
 * Prove over a time what placed units keep, seen from the last link that carries both.
 *
 * Every way is proven between the seconds at which a place jumps, and both sides of such a second
 * are read. A pair that breaks its gap tells each time in which it does, with the deepest place of it.
 *
 * @param pairs Pairs whose units all have a known way.
 * @param time Seconds within which the begin and the end of a breach are told.
 * @param findings Optional collector receiving all typed proof and knot-read findings in caller pair indices.
 * @param work Charged the links before each placement of them. The places read at the knots are reserved while in use.
 * @returns One entry for each pair in their order.
 */
export function provePlaced(
  placed: IPlacedUnits,
  pairs: readonly IAskedPair[],
  interval: IAutoMovieMotionInterval,
  time: number,
  findings?: StagedFinding[],
  work?: IAutoMovieWorkObserver,
): readonly IProvenPair[] {
  const place: IPlacedUnits["place"] = work
    ? (second, side, out) => {
        work.debit("operations", placed.bodies.links.length);
        placed.place(second, side, out);
      }
    : placed.place;
  return withPoseScratch(work, (allocate) =>
    proveOver({ ...placed, place }, pairs, interval, time, findings, allocate));
}

function proveOver(
  { bodies, breaks, bend, knots, place, prove, shapes, slots, vary }: IPlacedUnits,
  pairs: readonly IAskedPair[],
  { start, end }: IAutoMovieMotionInterval,
  time: number,
  findings: StagedFinding[] | undefined,
  allocate: (size: number) => Float64Array,
): readonly IProvenPair[] {
  const borders: readonly number[] = [
    start,
    ...breaks.filter((second) => second > start && second < end),
    end,
  ];
  const proven = pairs.map((pair, origIndex) => ({
    pair,
    origIndex,
    least: Infinity,
    breaches: [] as IPairBreach[],
    open: [] as IProvenPair["open"][number][],
    findings: [] as StagedFinding[],
  }));
  const pending = new Map<number, {
    readonly pair: AutoMoviePhysicsClearanceProof.IPair;
    readonly entry: (typeof proven)[number];
    readonly breaches: IPairBreach[];
    readonly index: number;
  }[]>();
  const recordFindings = (
    raw: readonly StagedFinding[],
    resolveEntry: (index: number) => (typeof proven)[number] | undefined,
    entries: readonly (typeof proven)[number][],
  ): void => {
    for (let i = 0; i < raw.length; ++i) {
      const finding = raw[i]!;
      if (finding.segments[0] === "pairs" && typeof finding.segments[1] === "number") {
        const from = finding.segments[1];
        const entry = resolveEntry(from);
        if (entry !== undefined) {
          const remapped = remapPairIndex(finding, from, entry.origIndex);
          entry.findings.push(remapped);
          findings?.push(remapped);
          continue;
        }
      }
      findings?.push(finding);
      if (finding.segments[0] === "places" && typeof finding.segments[1] === "number") {
        const slot = finding.segments[1];
        for (const entry of entries) {
          if (slots[entry.pair.a] === slot || slots[entry.pair.b] === slot)
            entry.findings.push(finding);
        }
      } else {
        for (const entry of entries) entry.findings.push(finding);
      }
    }
  };
  // One proof has one slack for all of its pairs.
  const bySlack: Map<number, (typeof proven)[number][]> = new Map();
  for (let i: number = 0; i < proven.length; ++i) {
    const entry = proven[i]!;
    const slack: number = entry.pair.law.slack;
    let group = bySlack.get(slack);
    if (group === undefined) {
      group = [];
      bySlack.set(slack, group);
    }
    group.push(entry);
  }
  for (const [slack, own] of bySlack) {
    const asked: readonly AutoMoviePhysicsClearanceProof.IPair[] = own.map(
      ({ pair: { a, b, law: { gap, isFirstInside, type } } }) => {
        const [first, second] = type === "inside" && !isFirstInside
          ? [b, a]
          : [a, b];
        return {
          type: type === "inside" ? "inside" : "apart",
          a: slots[first]!,
          b: slots[second]!,
          gap,
        };
      },
    );
    for (let part: number = 1; part < borders.length; ++part) {
      const interval: IAutoMovieMotionInterval = {
        start: borders[part - 1]!,
        end: borders[part]!,
      };
      const proved = prove({
        pairs: asked,
        domain: [{ from: interval.start, to: interval.end }],
        place: (at, out) =>
          place(
            at[0]!,
            at[0]! > interval.start && at[0]! >= interval.end ? "left" : "right",
            out,
          ),
        vary,
        bend,
        slack,
        resolution: Float64Array.of(time),
        until: "each",
        preserveLeaves: true,
        most: mostPoses(interval, time),
        ...(shapes !== undefined && { shapes }),
      });
      const proofFindings = findingsOf(proved);
      if (proofFindings.length > 0)
        recordFindings(proofFindings, (index) => own[index], own);
      const answers = proved.value;
      for (const { pair: number, least, reason, spans, type } of answers) {
        const one = own[number]!;
        one.least = Math.min(one.least, least);
        if ((type === "untested" || type === "undecided") &&
          spans.length === 0) {
          one.open.push({ interval, missing: reason! });
          continue;
        }
        for (let index = 0; index < spans.length; ++index) {
          const { from, to, missed, worst, below, cause } = spans[index]!;
          const during: IAutoMovieMotionInterval = {
            start: from[0]!,
            end: to[0]!,
          };
          const missing = cause === "budget" ? SPENT
            : cause === "unsupported" ? reason ?? "The motion has no supported distance bound."
            : cause === "unresolved" ? "The distance remains unresolved at the requested resolution."
            : reason ?? SPENT;
          // An observation does not settle the rest of an uncertified leaf.
          const instant = interval.start === interval.end;
          if (below !== true) {
            // A measurement reports a crossing bracket to the requested time resolution.
            // Only attach an edge to a proven interior on its witnessed side.
            if (edgeOf(spans[index]!, spans[index + 1], true, time) ||
              edgeOf(spans[index]!, spans[index - 1], false, time)) continue;
            const unseen = worst === null && missed.from === null && missed.to === null;
            // Physics keeps unfinished leaves separate to protect witnesses.
            // Consecutive unreadable leaves of the same proof need one report.
            const priorSpan = spans[index - 1];
            if (unseen && cause === "unsupported" && priorSpan?.cause === cause &&
              !priorSpan.below && priorSpan.worst === null &&
              priorSpan.missed.from === null && priorSpan.missed.to === null &&
              priorSpan.to[0] === during.start) {
              const prior = one.open.at(-1)!;
              one.open[one.open.length - 1] = {
                interval: { start: prior.interval.start, end: during.end },
                missing,
              };
              continue;
            }
            if (!instant || unseen)
              one.open.push({ interval: during, missing });
            for (const point of [missed.from, worst, missed.to]) {
              if (point === null) continue;
              const second = point.at[0]!;
              if (second < interval.start || (instant ? second !== interval.start : second >= interval.end)) continue;
              const prior = one.breaches.at(-1);
              if (prior?.interval.start === second && prior.interval.end === second) continue;
              one.breaches.push({
                interval: { start: second, end: second },
                startsBelow: true,
                endsBelow: true,
                least: point.distance,
                worst: second,
              });
            }
            continue;
          }
          // A certified interval has an incoming limit at its end. That limit may be
          // deepest even though an isolated point at the excluded end would not count.
          let sample = worst ?? missed.from;
          if (missed.to && (!sample || missed.to.distance <= sample.distance)) sample = missed.to;
          if (sample === null) {
            one.open.push({ interval: during, missing });
            continue;
          }
          const { at, distance } = sample;
          const before = spans[index - 1];
          const after = spans[index + 1];
          const first = before && edgeOf(before, spans[index], true, time) ? before : spans[index]!;
          const last = after && edgeOf(after, spans[index], false, time) ? after : spans[index]!;
          one.breaches.push({
            interval: { start: first.from[0]!, end: last.to[0]! },
            startsBelow: first.missed.from !== null,
            endsBelow: last.missed.to !== null,
            least: distance,
            worst: at[0]!,
          });
          // Distance slack can settle a whole neighbourhood of the deepest
          // observation. Its piece may end at a still deeper turn. Compare
          // both ends inside this breach, leaving its proven borders intact.
          if (knots === undefined || knots.length <= 2 || distance <= least)
            continue;
          let low = 0;
          let high = knots.length;
          while (low < high) {
            const mid = (low + high) >>> 1;
            if (knots[mid]! < at[0]!) low = mid + 1;
            else high = mid;
          }
          const next = knots[low] === at[0] ? low + 1 : low;
          for (const i of [low - 1, next]) {
            const knot = knots[i];
            if (
              knot === undefined ||
              knot <= during.start ||
              knot >= during.end
            )
              continue;
            const group = pending.get(knot) ?? [];
            group.push({
              pair: asked[number]!,
              entry: one,
              breaches: one.breaches,
              index: one.breaches.length - 1,
            });
            pending.set(knot, group);
          }
        }
      }
    }
  }
  // All pairs and slack groups at one knot share a single placement.
  if (pending.size > 0) {
    const places = allocate(7 * bodies.links.length);
    // Each proof pair keeps its identity across intervals. Gather the
    // geometry just once, then request only the slots needed at each knot.
    const numbers = new Map<AutoMoviePhysicsClearanceProof.IPair, number>();
    for (const group of pending.values())
      for (const { pair } of group)
        if (!numbers.has(pair)) numbers.set(pair, numbers.size);
    const read = shapes === undefined
      ? AutoMoviePhysicsClearance.prepare({ bodies, pairs: [...numbers.keys()] })
      : null;
    for (const [second, group] of pending) {
      if (read !== null) {
        place(second, "right", places);
        const knotResult = read(places, undefined, group.map(({ pair }) => numbers.get(pair)!));
        const knotFindings = findingsOf(knotResult);
        if (knotFindings.length > 0)
          recordFindings(
            knotFindings,
            (index) => group[index]?.entry,
            group.map(({ entry }) => entry),
          );
        const readings = knotResult.value;
        for (const [i, { breaches, index }] of group.entries()) {
          const reading = readings[i];
          const before = breaches[index]!;
          if (reading?.exact && reading.distance < before.least)
            breaches[index] =
              { ...before, least: reading.distance, worst: second };
        }
      } else {
        const knotRes = prove({
          pairs: group.map(({ pair }) => pair),
          domain: [{ from: second, to: second }],
          place: (_at, out) => place(second, "right", out),
          vary,
          bend,
          slack: group[0]!.entry.pair.law.slack,
          resolution: Float64Array.of(time),
          until: "whole",
          most: 4,
          shapes,
        });
        const knotFindings = findingsOf(knotRes);
        if (knotFindings.length > 0)
          recordFindings(
            knotFindings,
            (index) => group[index]?.entry,
            group.map(({ entry }) => entry),
          );
        for (const [i, { breaches, index }] of group.entries()) {
          const ans = knotRes.value[i];
          const worst = ans?.spans[0]?.worst;
          const before = breaches[index]!;
          if (worst && worst.distance < before.least)
            breaches[index] = { ...before, least: worst.distance, worst: second };
        }
      }
    }
  }
  return proven.map(({ pair, least, breaches, open, findings: own }) => ({
    pair,
    least,
    breaches,
    open,
    ...(own.length > 0 && { findings: distinctFindings(own) }),
  }));
}

/** A single finite boundary bracket belongs to the adjacent measured breach. */
function edgeOf(
  edge: AutoMoviePhysicsClearanceProof.ISpan,
  inside: AutoMoviePhysicsClearanceProof.ISpan | undefined,
  entering: boolean,
  time: number,
): boolean {
  if (!inside?.below || edge.below || edge.cause !== "unresolved" ||
    !Number.isFinite(edge.least) || edge.to[0]! - edge.from[0]! > time) return false;
  return entering
    ? edge.to[0] === inside.from[0] && edge.missed.from === null && edge.missed.to !== null
    : edge.from[0] === inside.to[0] && edge.missed.to === null && edge.missed.from !== null;
}

function remapPairIndex(
  finding: StagedFinding,
  from: number,
  to: number,
): StagedFinding {
  if (from === to) return finding;
  const segments = finding.segments.slice();
  segments[1] = to;
  const reason = finding.reason
    .replace(`Pair ${from} `, `Pair ${to} `)
    .replace(`of pair ${from} `, `of pair ${to} `);
  return { ...finding, segments, reason };
}

const SPENT: string = "The distance was not proven within the poses that were allowed.";

/**
 * Greatest number of poses for one proof, against a pair whose distance never leaves its limit.
 *
 * Halving a time down to the resolution everywhere places at most twice as many poses as it has
 * parts. The walk does so once, and once more when it looks for the deepest place of each breach.
 * Finer than the resolution it halves only around single seconds, for which the rest is enough.
 */
function mostPoses(
  { start, end }: IAutoMovieMotionInterval,
  time: number,
): number {
  return 4 * Math.ceil((end - start) / time) + 1024;
}
