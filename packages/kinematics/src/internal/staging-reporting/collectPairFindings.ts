import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedSet,
} from "@automovie/interface";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { IPairTable } from "../clearance-measuring/IPairTable";
import { pairSearch } from "../clearance-measuring/pairSearch";
import { preparePairTable } from "../clearance-measuring/preparePairTable";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { sameInput } from "../span-recalling/sameInput";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IAskedPair } from "./IAskedPair";
import type { IPairFinding } from "./IPairFinding";
import type { IPairMeeting } from "./IPairMeeting";
import type { ISolidUnit } from "./ISolidUnit";
import type { ITouch } from "./ITouch";
import type { ITouchLink } from "./ITouchLink";
import { boundLinks } from "./boundLinks";
import { drawnLinks } from "./drawnLinks";
import { findPassages } from "./findPassages";
import { findRigRules } from "./findRigRules";
import { groupBodies } from "./groupBodies";
import { listedGap } from "./listedGap";
import { pairLaw } from "./pairLaw";
import { placeUnits } from "./placeUnits";
import { preparePairRecall } from "./preparePairRecall";
import { readPairs } from "./readPairs";

/**
 * Collect raw per-interval pair findings and passage findings prior to `joinPairs`.
 *
 * Indexes interval-specific rig rules, touches, meetings, and prior clearance measurements once.
 * When global `clearance` is `null`, proves coverage per moving body pair before emitting a single
 * missing-`"clearance"` fallback directly (avoiding O(U^2) per-link probes and duplicate findings
 * while preserving exact precedence, body order, empty-rig checks, `inside`/`near`, split units,
 * and global-clearance fallback).
 */
export function collectPairFindings(
  context: IMeasureContext,
  near: boolean,
  measured: readonly AutoMovieKinematicsClearanceMeasuring.IMeasured[],
  clearanceFindings?: StagedFinding[],
): ICollectedPairs {
  const { motion, staging } = context;
  const { clearance } = staging.staging;
  const bodyCount: number = staging.bodies.length;
  const rigs: readonly (readonly AutoMovieKinematicsClearanceMeasuring.IRule[])[] =
    staging.bodies.map(({ rig }) => findRigRules(rig));
  const drawn: ReturnType<typeof drawnLinks> = drawnLinks(staging.bodies);
  const table: IPairTable = preparePairTable(context, rigs);
  const { all, meetings, shapes, times, touches } = table;

  const byBody: ISolidUnit[][] = Array.from(
    { length: bodyCount },
    () => [],
  );
  for (let i: number = 0; i < all.length; ++i) {
    const unit: ISolidUnit = all[i]!;
    byBody[unit.body]!.push(unit);
  }
  const timed = all.some(({ until }) => until !== undefined);
  const singleLinkBody: Uint8Array = new Uint8Array(bodyCount);
  for (let body: number = 0; body < bodyCount; ++body) {
    const own: readonly ISolidUnit[] = byBody[body]!;
    if (own.length === 0) {
      singleLinkBody[body] = 1;
    } else {
      const firstLink: number = own[0]!.link;
      let single: boolean = true;
      for (let i: number = 1; i < own.length; ++i) {
        if (own[i]!.link !== firstLink) {
          single = false;
          break;
        }
      }
      singleLinkBody[body] = single ? 1 : 0;
    }
  }

  const recall = preparePairRecall(measured, staging.staging.tolerance.time);

  const nameLinksFast = (a: ISolidUnit, b: ISolidUnit): string | null => {
    if (singleLinkBody[a.body] === 1 && singleLinkBody[b.body] === 1)
      return null;
    const nameA: string = staging.bodies[a.body]!.rig.links[a.link]!.id;
    const nameB: string = staging.bodies[b.body]!.rig.links[b.link]!.id;
    return `${nameA} and ${nameB}`;
  };

  let lawProbes: number = 0;
  const findings: IPairFinding[] = [];

  for (let tIdx: number = 0; tIdx < times.length; ++tIdx) {
    const interval: IAutoMovieMotionInterval = times[tIdx]!;
    const middle = interval.start + (interval.end - interval.start) / 2;
    const second = middle < interval.end ? middle : interval.start;
    const until = second === interval.start ? interval.end : second;
    const isNow = (iv: IAutoMovieMotionInterval): boolean =>
      iv.start <= second && until <= iv.end;

    const present: number[] = [];
    const unitsByBody = timed ? byBody.map((row) => row.filter(({ until }) =>
      until === undefined || second < until)) : byBody;
    const isPresent: Uint8Array = new Uint8Array(bodyCount);
    const bodyOffset: Int32Array = new Int32Array(bodyCount).fill(-1);
    const units: ISolidUnit[] = [];
    for (let body: number = 0; body < bodyCount; ++body) {
      if (!motion.bodies[body]!.exists.some(isNow)) continue;
      present.push(body);
      isPresent[body] = 1;
      bodyOffset[body] = units.length;
      const own: readonly ISolidUnit[] = unitsByBody[body]!;
      for (let u: number = 0; u < own.length; ++u) units.push(own[u]!);
    }
    // Two bodies can need a missing-solids finding even with no units.
    // A lone body needs two units before its movement can affect any pair.
    if (present.length < 2 && units.length < 2) continue;
    const { moves } = table;

    const untested = (
      a: number,
      b: number,
      part: string | null,
      missingText: string,
    ): IPairFinding => ({
      a,
      b,
      statement: -1,
      part,
      interval,
      least: null,
      worst: null,
      outcome: { type: "untested", missing: missingText },
    });

    const missing: IPairFinding[] = [];
    const missingSeen: Set<string> = new Set();
    const recordMissing = (a: number, b: number, missingText: string): void => {
      const key: string = `${a}:${b}:${missingText}`;
      if (missingSeen.has(key)) return;
      missingSeen.add(key);
      missing.push(untested(a, b, null, missingText));
    };

    // Empty-rig checks preserve exact body order (`[a, b].find(...)`).
    for (let i: number = 0; i < present.length; ++i) {
      const a: number = present[i]!;
      for (let j: number = i + 1; j < present.length; ++j) {
        const b: number = present[j]!;
        if (!moves[a] && !moves[b]) continue;
        const empty: number | undefined =
          byBody[a]!.length === 0
            ? a
            : byBody[b]!.length === 0
              ? b
              : undefined;
        if (empty !== undefined)
          missing.push(
            untested(a, b, null, `solids of ${staging.bodies[empty]!.id}`),
          );
      }
    }

    const activeTouches: readonly ITouch[] = touches.filter(
      ({ interval: iv }) => isNow(iv),
    );
    const activeMeetings: readonly IActiveMeeting[] = meetings
      .filter(({ interval: iv }) => isNow(iv))
      .map((one) => ({
        ...one,
        bodiesA: groupBodies(context, one.a, second, "right"),
        bodiesB: groupBodies(context, one.b, second, "right"),
      }));

    const rules: Parameters<typeof pairLaw>[0] = {
      staging,
      rigs,
      drawn,
      second,
      until,
      touches: activeTouches,
      meetings: activeMeetings,
    };

    // Lazily bound links only if at least one eligible pair needs a distance check.
    let distanceFn:
      | ((a: number, linkA: number, b: number, linkB: number) => number)
      | null = null;
    const getDistance = (): ((
      a: number,
      linkA: number,
      b: number,
      linkB: number,
    ) => number) => {
      if (distanceFn === null)
        distanceFn = boundLinks(motion, present, interval);
      return distanceFn;
    };

    const asked: IAskedPair[] = [];

    const evaluatePair = (idxA: number, idxB: number): void => {
      const one: ISolidUnit = units[idxA]!;
      const other: ISolidUnit = units[idxB]!;
      ++lawProbes;
      const law = pairLaw(rules, one, other);
      if (typeof law === "string") {
        recordMissing(one.body, other.body, law);
      } else if (law) {
        const sep: number =
          law.type === "inside"
            ? 0
            : getDistance()(one.body, one.link, other.body, other.link);
        if (law.type === "inside" || !(sep > 0 && sep > listedGap(law, near))) {
          asked.push({ a: idxA, b: idxB, law });
        }
      }
    };

    // Index active meetings and touches per ordered body pair (lo <= hi).
    const meetingsByPair: Map<number, IMeetingCandidate[]> = new Map();
    const touchesByPair: Map<number, ITouchCandidate[]> = new Map();
    const bodyPairKey = (lo: number, hi: number): number =>
      lo * bodyCount + hi;

    for (let mIdx: number = 0; mIdx < activeMeetings.length; ++mIdx) {
      const meeting: IActiveMeeting = activeMeetings[mIdx]!;
      const sideA: Map<number, readonly number[]> = matchSetByBody(
        meeting.a,
        meeting.bodiesA,
        present,
        unitsByBody,
      );
      const sideB: Map<number, readonly number[]> = matchSetByBody(
        meeting.b,
        meeting.bodiesB,
        present,
        unitsByBody,
      );
      const seenPairs: Set<number> = new Set();
      for (const bodyA of sideA.keys()) {
        for (const bodyB of sideB.keys()) {
          const lo: number = bodyA <= bodyB ? bodyA : bodyB;
          const hi: number = bodyA <= bodyB ? bodyB : bodyA;
          const pk: number = bodyPairKey(lo, hi);
          if (seenPairs.has(pk)) continue;
          seenPairs.add(pk);
          const dirLo: readonly number[] = sideA.get(lo) ?? [];
          const dirHi: readonly number[] = sideB.get(hi) ?? [];
          const revLo: readonly number[] = sideB.get(lo) ?? [];
          const revHi: readonly number[] = sideA.get(hi) ?? [];
          const nLo: number = unitsByBody[lo]!.length;
          const nHi: number = unitsByBody[hi]!.length;
          const coversAll: boolean =
            (dirLo.length === nLo && dirHi.length === nHi) ||
            (revLo.length === nLo && revHi.length === nHi);
          let list = meetingsByPair.get(pk);
          if (list === undefined) {
            list = [];
            meetingsByPair.set(pk, list);
          }
          list.push({
            meeting,
            dirLo,
            dirHi,
            revLo,
            revHi,
            coversAll,
          });
        }
      }
    }

    for (let k: number = 0; k < activeTouches.length; ++k) {
      const touch: ITouch = activeTouches[k]!;
      const linksA: Map<number, readonly number[]> = matchTouchByBody(
        touch.a,
        isPresent,
        unitsByBody,
      );
      const linksB: Map<number, readonly number[]> = matchTouchByBody(
        touch.b,
        isPresent,
        unitsByBody,
      );
      const seenPairs: Set<number> = new Set();
      for (const bodyA of linksA.keys()) {
        for (const bodyB of linksB.keys()) {
          const lo: number = bodyA <= bodyB ? bodyA : bodyB;
          const hi: number = bodyA <= bodyB ? bodyB : bodyA;
          const pk: number = bodyPairKey(lo, hi);
          if (seenPairs.has(pk)) continue;
          seenPairs.add(pk);
          let list = touchesByPair.get(pk);
          if (list === undefined) {
            list = [];
            touchesByPair.set(pk, list);
          }
          list.push({
            dirLo: linksA.get(lo) ?? [],
            dirHi: linksB.get(hi) ?? [],
            revLo: linksB.get(lo) ?? [],
            revHi: linksA.get(hi) ?? [],
          });
        }
      }
    }

    // Evaluate all moving body pairs (A <= B) in exact body order.
    for (let pi: number = 0; pi < present.length; ++pi) {
      const bodyA: number = present[pi]!;
      const unitsA: readonly ISolidUnit[] = unitsByBody[bodyA]!;
      const nA: number = unitsA.length;
      if (nA === 0) continue;
      const offA: number = bodyOffset[bodyA]!;

      // 1. Same-body pairs (A === A): global clearance never applies; only rig rules,
      //    self-meetings, or self-touches can ever produce a non-null law.
      if (moves[bodyA] && nA > 1) {
        const pk: number = bodyPairKey(bodyA, bodyA);
        const selfRules = rigs[bodyA]!;
        const selfMeetings = meetingsByPair.get(pk);
        const selfTouches = touchesByPair.get(pk);
        if (
          selfRules.length > 0 ||
          selfMeetings !== undefined ||
          selfTouches !== undefined
        ) {
          const candidates: Set<number> = new Set();
          const addSame = (
            left: readonly number[],
            right: readonly number[],
          ): void => {
            for (let x: number = 0; x < left.length; ++x) {
              const u: number = left[x]!;
              for (let y: number = 0; y < right.length; ++y) {
                const v: number = right[y]!;
                if (u === v) continue;
                const lo: number = u < v ? u : v;
                const hi: number = u < v ? v : u;
                candidates.add(lo * nA + hi);
              }
            }
          };
          for (let r: number = 0; r < selfRules.length; ++r) {
            const rule = selfRules[r]!;
            const mA: number[] = matchParts(rule.a, unitsA);
            const mB: number[] = matchParts(rule.b, unitsA);
            addSame(mA, mB);
          }
          if (selfMeetings !== undefined)
            for (let m: number = 0; m < selfMeetings.length; ++m) {
              const mc = selfMeetings[m]!;
              addSame(mc.dirLo, mc.dirHi);
              addSame(mc.revLo, mc.revHi);
            }
          if (selfTouches !== undefined)
            for (let t: number = 0; t < selfTouches.length; ++t) {
              const tc = selfTouches[t]!;
              addSame(tc.dirLo, tc.dirHi);
              addSame(tc.revLo, tc.revHi);
            }
          const sorted: number[] = Array.from(candidates).sort((x, y) => x - y);
          for (let c: number = 0; c < sorted.length; ++c) {
            const code: number = sorted[c]!;
            const u: number = Math.floor(code / nA);
            const v: number = code - u * nA;
            evaluatePair(offA + u, offA + v);
          }
        }
      }

      // 2. Cross-body pairs (A < B).
      for (let pj: number = pi + 1; pj < present.length; ++pj) {
        const bodyB: number = present[pj]!;
        if (!moves[bodyA] && !moves[bodyB]) continue;
        const unitsB: readonly ISolidUnit[] = unitsByBody[bodyB]!;
        const nB: number = unitsB.length;
        if (nB === 0) continue;
        const offB: number = bodyOffset[bodyB]!;
        const pk: number = bodyPairKey(bodyA, bodyB);
        const pairMeetings = meetingsByPair.get(pk);
        const pairTouches = touchesByPair.get(pk);

        // Locate the last whole-body covering meeting (if any).
        let lastCoverIdx: number = -1;
        if (pairMeetings !== undefined) {
          for (let m: number = pairMeetings.length - 1; m >= 0; --m) {
            if (pairMeetings[m]!.coversAll) {
              lastCoverIdx = m;
              break;
            }
          }
        }

        if (clearance !== null) {
          // Even with global clearance, a final whole-body `pass` proves every pair null.
          if (
            lastCoverIdx >= 0 &&
            lastCoverIdx === pairMeetings!.length - 1 &&
            pairMeetings![lastCoverIdx]!.meeting.law.type === "pass"
          )
            continue;
          for (let i: number = 0; i < nA; ++i)
            for (let j: number = 0; j < nB; ++j)
              evaluatePair(offA + i, offB + j);
          continue;
        }

        // Global clearance is `null`.
        if (pairMeetings === undefined && pairTouches === undefined) {
          // Proven uncovered across all nA * nB unit pairs: emit 1 fallback, 0 per-link probes.
          recordMissing(bodyA, bodyB, "clearance");
          continue;
        }

        if (lastCoverIdx >= 0) {
          const cover: IMeetingCandidate = pairMeetings![lastCoverIdx]!;
          const coverLaw = cover.meeting.law;
          if (coverLaw.type === "pass") {
            if (lastCoverIdx === pairMeetings!.length - 1) continue;
            // Only pairs touched by meetings AFTER the whole-body pass can be non-null.
            const afterPairs: number[] = collectCrossCandidates(
              pairMeetings!.slice(lastCoverIdx + 1),
              undefined,
              nB,
            );
            for (let c: number = 0; c < afterPairs.length; ++c) {
              const code: number = afterPairs[c]!;
              const i: number = Math.floor(code / nB);
              const j: number = code - i * nB;
              evaluatePair(offA + i, offB + j);
            }
            continue;
          }
          if (coverLaw.type === "clear" && coverLaw.margin === undefined) {
            // Whole-body clear without margin returns `"clearance"` unless overridden later.
            const afterPairs: number[] =
              lastCoverIdx < pairMeetings!.length - 1
                ? collectCrossCandidates(
                    pairMeetings!.slice(lastCoverIdx + 1),
                    undefined,
                    nB,
                  )
                : [];
            if (afterPairs.length < nA * nB)
              recordMissing(bodyA, bodyB, "clearance");
            for (let c: number = 0; c < afterPairs.length; ++c) {
              const code: number = afterPairs[c]!;
              const i: number = Math.floor(code / nB);
              const j: number = code - i * nB;
              evaluatePair(offA + i, offB + j);
            }
            continue;
          }
          // Whole-body solid/stick/explicit-margin clear applies to every pair.
          for (let i: number = 0; i < nA; ++i)
            for (let j: number = 0; j < nB; ++j)
              evaluatePair(offA + i, offB + j);
          continue;
        }

        // Only partial meetings and/or touches exist: collect covered candidates and prove coverage.
        const candidates: number[] = collectCrossCandidates(
          pairMeetings,
          pairTouches,
          nB,
        );
        if (candidates.length < nA * nB)
          recordMissing(bodyA, bodyB, "clearance");
        for (let c: number = 0; c < candidates.length; ++c) {
          const code: number = candidates[c]!;
          const i: number = Math.floor(code / nB);
          const j: number = code - i * nB;
          evaluatePair(offA + i, offB + j);
        }
      }
    }

    for (let i: number = 0; i < missing.length; ++i) findings.push(missing[i]!);
    if (asked.length === 0) continue;

    // Filter `units` to only those referenced by `asked` so placeUnits never prepares unasked bodies.
    const usedIndex: Map<number, number> = new Map();
    const askedUnits: ISolidUnit[] = [];
    const remap = (index: number): number => {
      const hit: number | undefined = usedIndex.get(index);
      if (hit !== undefined) return hit;
      const next: number = askedUnits.length;
      usedIndex.set(index, next);
      askedUnits.push(units[index]!);
      return next;
    };
    const remappedAsked: readonly IAskedPair[] = asked.map(({ a, b, law }) => ({
      a: remap(a),
      b: remap(b),
      law,
    }));
    // Do not remove a single pair from a shared walk. The remaining pairs
    // would inherit its poses and could lose a knot of its movement.
    if (!near && measured.length > 0) {
      const recalled: IPairFinding[] = [];
      let previous: AutoMovieKinematicsClearanceMeasuring.IPairSearch | undefined;
      const complete = remappedAsked.every(({ a, b, law }, index) => {
        if (law.type === "inside" || (law.type === "solid" && law.statement >= 0)) return false;
        const one = askedUnits[a]!;
        const other = askedUnits[b]!;
        const known = recall(law, one, other, interval, ({ rigs }, entry) => {
          if (!entry || entry.pair !== index || entry.search.size !== remappedAsked.length) return false;
          const { search } = entry;
          // Staging supplies the shapes. Played rigs alone only identify the placement.
          if (!rigs || !sameInput(rigs[0], staging.bodies[one.body]!.rig) ||
              !sameInput(rigs[1], staging.bodies[other.body]!.rig)) return false;
          previous ??= search;
          return previous === search;
        });
        if (known === null) return false;
        for (const found of known)
          recalled.push({
            a: one.body, b: other.body, statement: law.statement,
            part: nameLinksFast(one, other), ...found,
          });
        return true;
      });
      if (complete && previous && sameInput(previous, pairSearch(
        motion, interval, remappedAsked.length, askedUnits.map(({ body }) => body),
      ))) {
        for (const found of recalled) findings.push(found);
        continue;
      }
    }
    const placed = placeUnits(motion, askedUnits, interval, shapes);
    const read = readPairs(
      placed,
      remappedAsked,
      interval,
      near,
      staging.staging.tolerance.time,
      clearanceFindings,
    );
    for (let i: number = 0; i < read.length; ++i) {
      const { pair, ...found } = read[i]!;
      findings.push({
        a: askedUnits[pair.a]!.body,
        b: askedUnits[pair.b]!.body,
        statement: pair.law.statement,
        // What is only told is told once for both bodies. What is wrong names its links.
        part:
          found.outcome.type === "met"
            ? null
            : nameLinksFast(askedUnits[pair.a]!, askedUnits[pair.b]!),
        ...found,
      });
    }
  }

  const needsRigMoves: boolean = staging.bodies.some(
    ({ rig }, body) =>
      motion.bodies[body]!.exists.length > 0 &&
      (rig.rig.relations?.some((relation) => relation.type !== "covered") ?? false),
  );
  return {
    findings,
    passages: findPassages(context, meetings, clearanceFindings),
    lawProbes,
    ...(needsRigMoves ? { moves: table.moves } : {}),
  };
}

function matchParts(
  { links, solids }: AutoMovieKinematicsClearanceMeasuring.IParts,
  units: readonly ISolidUnit[],
): number[] {
  const out: number[] = [];
  for (let i: number = 0; i < units.length; ++i) {
    const u: ISolidUnit = units[i]!;
    if (
      links.includes(u.link) ||
      u.numbers.every((num) => solids.includes(num))
    )
      out.push(i);
  }
  return out;
}

function matchSetByBody(
  set: IAutoMovieResolvedSet,
  bodies: ReadonlySet<number>,
  present: readonly number[],
  unitsByBody: readonly (readonly ISolidUnit[])[],
): Map<number, readonly number[]> {
  const matched: Map<number, readonly number[]> = new Map();
  for (let i: number = 0; i < present.length; ++i) {
    const body: number = present[i]!;
    const ownUnits: readonly ISolidUnit[] = unitsByBody[body]!;
    if (ownUnits.length === 0) continue;
    const part = set.parts.find((p) => p.body === body);
    if (part === undefined) {
      if (!bodies.has(body)) continue;
      matched.set(
        body,
        Array.from({ length: ownUnits.length }, (_, idx) => idx),
      );
    } else {
      const indices: number[] = [];
      for (let u: number = 0; u < ownUnits.length; ++u) {
        const unit: ISolidUnit = ownUnits[u]!;
        if (
          part.links.includes(unit.link) ||
          unit.numbers.every((num) => part.solids.includes(num))
        )
          indices.push(u);
      }
      if (indices.length > 0) matched.set(body, indices);
    }
  }
  return matched;
}

function matchTouchByBody(
  links: readonly ITouchLink[],
  isPresent: Uint8Array,
  unitsByBody: readonly (readonly ISolidUnit[])[],
): Map<number, readonly number[]> {
  const byBody: Map<number, Set<number>> = new Map();
  for (let i: number = 0; i < links.length; ++i) {
    const { body, link } = links[i]!;
    if (body < 0 || isPresent[body] !== 1) continue;
    let set = byBody.get(body);
    if (set === undefined) {
      set = new Set();
      byBody.set(body, set);
    }
    set.add(link);
  }
  const matched: Map<number, readonly number[]> = new Map();
  for (const [body, linkSet] of byBody.entries()) {
    const ownUnits: readonly ISolidUnit[] = unitsByBody[body]!;
    const indices: number[] = [];
    for (let u: number = 0; u < ownUnits.length; ++u)
      if (linkSet.has(ownUnits[u]!.link)) indices.push(u);
    if (indices.length > 0) matched.set(body, indices);
  }
  return matched;
}

function collectCrossCandidates(
  meetings: readonly IMeetingCandidate[] | undefined,
  touches: readonly ITouchCandidate[] | undefined,
  nB: number,
): number[] {
  const set: Set<number> = new Set();
  const add = (loList: readonly number[], hiList: readonly number[]): void => {
    for (let x: number = 0; x < loList.length; ++x) {
      const base: number = loList[x]! * nB;
      for (let y: number = 0; y < hiList.length; ++y)
        set.add(base + hiList[y]!);
    }
  };
  if (meetings !== undefined)
    for (let m: number = 0; m < meetings.length; ++m) {
      const mc = meetings[m]!;
      add(mc.dirLo, mc.dirHi);
      add(mc.revLo, mc.revHi);
    }
  if (touches !== undefined)
    for (let t: number = 0; t < touches.length; ++t) {
      const tc = touches[t]!;
      add(tc.dirLo, tc.dirHi);
      add(tc.revLo, tc.revHi);
    }
  return Array.from(set).sort((x, y) => x - y);
}

type IActiveMeeting = IPairMeeting & {
  readonly bodiesA: ReadonlySet<number>;
  readonly bodiesB: ReadonlySet<number>;
};

interface IMeetingCandidate {
  readonly meeting: IActiveMeeting;
  readonly dirLo: readonly number[];
  readonly dirHi: readonly number[];
  readonly revLo: readonly number[];
  readonly revHi: readonly number[];
  readonly coversAll: boolean;
}

interface ITouchCandidate {
  readonly dirLo: readonly number[];
  readonly dirHi: readonly number[];
  readonly revLo: readonly number[];
  readonly revHi: readonly number[];
}

interface ICollectedPairs {
  readonly findings: readonly IPairFinding[];
  readonly passages: readonly IPairFinding[];
  readonly lawProbes: number;
  readonly moves?: readonly boolean[];
}
