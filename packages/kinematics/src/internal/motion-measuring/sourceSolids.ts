import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedSet,
} from "@automovie/interface";
import {
  AutoMoviePhysicsClearance,
  AutoMoviePhysicsClearancePreparing,
  AutoMoviePhysicsClearanceReading,
  type AutoMoviePhysicsClearanceProof,
} from "@automovie/physics";

import { speedRest } from "../curve-writing/speedRest";
import { distinctFindings } from "../finding-placing/distinctFindings";
import { findingsOf } from "../finding-placing/findingsOf";
import { boundFrames } from "../frame-moving/boundFrames";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { BOUND_ROUNDING } from "../staged-motion/BOUND_ROUNDING";
import { isWhole } from "../staged-motion/isWhole";
import type { IFramePlayer } from "./IFramePlayer";
import type { IMeasureContext } from "./IMeasureContext";
import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureRange } from "./IMeasureRange";
import type { IMeasureSource } from "./IMeasureSource";
import type { ISetLink } from "./ISetLink";
import { areStill } from "./areStill";
import { boundDifference } from "./boundDifference";
import { carriedBodies } from "./carriedBodies";
import { carryingTimes } from "./carryingTimes";
import { cutFrames } from "./cutFrames";
import { directedSum } from "./directedSum";
import { linkChain } from "./linkChain";
import { nearestPairs } from "./nearestPairs";
import { openMeasure } from "./openMeasure";
import { prepareFramePlayer } from "./prepareFramePlayer";
import { rangeOf } from "./rangeOf";
import { sampleSeen } from "./sampleSeen";
import { setLinks } from "./setLinks";

/** Preserve directed subtraction even when the gap itself is representable. */
const EXACT_OFFSETS = [[0, 0]] as const;

/**
 * The least distance between two groups of solids, or how far one stays inside the other.
 *
 * Readings supply the distances. Bounds on translation and sphere centre travel
 * can also certify a trace between those readings. A link that shall be
 * inside several others is as far inside as in the best of them, which is a lower bound where they
 * hold it only together.
 *
 * What a body carries belongs to its group while a relation holds it, so the groups are
 * made anew between two edges of relations.
 */
export function sourceSolids(
  context: IMeasureContext,
  a: IAutoMovieResolvedSet,
  b: IAutoMovieResolvedSet,
  inside: boolean,
  interval: IAutoMovieMotionInterval,
): IMeasureSource {
  const { motion, staging } = context;
  const collected: StagedFinding[] = [];
  const known: Map<string, IPairing | IMeasureOpen> = new Map();
  const links = (
    set: IAutoMovieResolvedSet,
    second: number,
    side: AutoMovieCompilerSide,
  ): readonly ISetLink[] => {
    const own: readonly number[] = set.parts.map(({ body }) => body);
    return setLinks(
      context,
      set,
      set.carried
        ? carriedBodies(
            motion,
            (body) => staging.bodies[body]!.fixed,
            own,
            second,
            side,
          )
        : [],
    );
  };
  const pairingAt = (
    second: number,
    side: AutoMovieCompilerSide,
  ): IPairing | IMeasureOpen => {
    const [one, other] = [links(a, second, side), links(b, second, side)];
    const key: string = [one, other].map((group) => group.map((
      { body, link },
    ) => `${body}.${link}`).join()).join(
      "|",
    );
    const before: IPairing | IMeasureOpen | undefined = known.get(key);
    if (before) return before;
    const made: IPairing | IMeasureOpen = pairLinks(
      context,
      one,
      other,
      inside,
      interval.start < interval.end,
      collected,
    );
    known.set(key, made);
    return made;
  };
  const first = pairingAt(interval.start, "right");
  const measure = (
    second: number,
    side: AutoMovieCompilerSide,
    sampled: boolean,
  ): IMeasureRange | IMeasureOpen => {
    const pairing = a.carried || b.carried ? pairingAt(second, side) : first;
    if ("type" in pairing) return pairing;
    const { frames, player, groups, reader, choose } = pairing;
    const placed = player.place(frames, second, side);
    if ("type" in placed) {
      if (placed.findings) collected.push(...placed.findings);
      return placed;
    }
    const places = new Float64Array(7 * placed.length);
    for (
      const [index, { at: { position: p, rotation: q } }] of
      placed.entries()
    ) {
      places.set([p.x, p.y, p.z, q.x, q.y, q.z, q.w], 7 * index);
    }
    // At a single instant the proof depends on the exactness of every pair.
    let selected = sampled && choose
      ? choose(placed.map(({ at }) => at))
      : undefined;
    let read = reader(places, undefined, selected);
    // Errors refer to positions in the request. Preserve those of the full list.
    if (!read.success && selected) {
      selected = undefined;
      read = reader(places);
    }
    const readFindings: readonly StagedFinding[] = remapSelectionFindings(
      findingsOf(read),
      selected,
    );
    if (readFindings.length > 0) collected.push(...readFindings);
    if (!read.success) {
      const witness = bestAvailableWitness(read.value, groups);
      const opened = openMeasure(read);
      return {
        ...opened,
        ...(readFindings.length > 0 && { findings: readFindings }),
        ...(witness && { witness }),
      };
    }
    const readings = read.value;
    // Both extrema are monotone. Apply them to each endpoint separately,
    // including when several contenders round to the same distance.
    const select = (get: (one: AutoMoviePhysicsClearanceReading.IReading) => number): number => {
      let result = Infinity;
      if (groups === null) {
        for (const one of readings) result = Math.min(result, get(one));
      } else {
        for (const group of groups) {
          let best = -Infinity;
          for (const pair of group) best = Math.max(best, get(readings[pair]!));
          result = Math.min(result, best);
        }
      }
      return result;
    };
    const value = select((one) => one.distance);
    const least = select((one) => one.near);
    const most = select((one) => one.far);
    const range = rangeOf(
      { least, most, first: value, last: value },
      !sampled && readings.every(({ exact }) => exact) ? "proof" : "samples",
    );
    const offset = (upper: boolean): number => select((one) => {
      const key = upper ? "far" : "near";
      const residual = one.near <= most && one.far >= least ? one.residual : undefined;
      return residual
        ? boundDifference(one.distance, value, residual[key], upper)
        : boundDifference(one[key], value, 0, upper);
    });
    return {
      ...range,
      offsets: least !== value || most !== value
        ? [[offset(false), offset(true)] as const]
        : EXACT_OFFSETS,
      ...(readFindings.length > 0 && { findings: readFindings }),
    };
  };
  const { enclose } = sampleSeen((second, side) => measure(second, side, true));
  const knots = new Set<number>();
  const gather = (
    pairing: IPairing | IMeasureOpen,
    during: IAutoMovieMotionInterval,
  ): void => {
    if ("type" in pairing) return;
    const covered = new Set<number>();
    for (const pair of pairing.pairs) {
      const from = pairing.frames[pair.b]!;
      const to = pairing.frames[pair.a]!;
      // Different bodies contribute independent chains. On the same body
      // the common prefix cancels and the cuts depend on both endpoints.
      if (from.body !== to.body) {
        if (covered.has(pair.a) && covered.has(pair.b)) continue;
        covered.add(pair.a);
        covered.add(pair.b);
      }
      for (const cut of cutFrames(motion, from, to, during, context.eventCuts)) knots.add(cut);
    }
  };
  if (a.carried || b.carried) {
    // A later pickup introduces frames whose bends do not occur on either
    // named body. A previously empty group can acquire its first solid here.
    for (const { start, end, second } of carryingTimes(motion, interval)) {
      if (start > interval.start) knots.add(start);
      gather(pairingAt(second, "right"), { start, end });
    }
  } else gather(first, interval);
  // A translation by d changes a signed gap by at most |d|. Taking the
  // least or greatest of many gaps preserves their largest speed limit.
  // The nearest pair may change, so no higher derivative follows.
  const translations = new Map<IPairing, ReturnType<typeof boundFrames>>();
  const boundChange = (pairing: IPairing, start: number, end: number, span?: number): number | null => {
    let frames: ReturnType<typeof boundFrames> | undefined = translations.get(pairing);
    if (frames === undefined) {
      if (staging.bodies.some(({ rig }) => isWhole(rig))) return null;
      // cutFrames omits the common carrier of links on one body. Bound
      // their translations below that carrier, in the same axes as the cuts.
      const base = pairing.frames[0]!;
      let within: IAutoMovieResolvedFrameFixed | null = null;
      if (pairing.frames.every(({ body }) => body === base.body)) {
        const { rig } = motion.bodies[base.body]!;
        const common = linkChain(rig, base.link);
        let firstShared = 0;
        for (let i = 1; i < pairing.frames.length && firstShared + 1 < common.length; ++i) {
          const chain = linkChain(rig, pairing.frames[i]!.link);
          let shared = 0;
          while (shared < chain.length && shared < common.length - firstShared &&
            common[common.length - 1 - shared] === chain[chain.length - 1 - shared]) ++shared;
          firstShared = common.length - shared;
        }
        within = { ...base, link: common[firstShared]! };
      }
      frames = boundFrames(context, context.pieces, pairing.frames, within);
      translations.set(pairing, frames);
    }
    const changes = new Float64Array(pairing.frames.length);
    for (let index: number = 0; index < changes.length; ++index) {
      const place = frames.bound(index, "place", start, end);
      if (place === null) return null;
      changes[index] = span === undefined ? place[1]! : speedRest(place[1]!, span);
      // A sphere turns about its centre without changing the occupied set.
      // Only an offset from the link origin contributes to the travel.
      const spin = frames.bound(index, "attitude", start, end)?.[1];
      if (spin === 0) continue;
      const arm = pairing.arm(index, span !== undefined);
      if (arm === 0) continue;
      if (arm === Infinity) return null;
      // Every point moves by at most the diameter, even when a turn
      // cannot be bounded by a rate. The shorter arc can improve this.
      if (spin === undefined && span === undefined) return null;
      const turn = span === undefined ? spin! : Math.min(2, speedRest(spin ?? Infinity, span));
      changes[index] = (changes[index]! + turn * arm) * (1 + BOUND_ROUNDING);
    }
    let change = 0;
    for (const pair of pairing.pairs)
      change = Math.max(change, directedSum(changes[pair.a]!, changes[pair.b]!, true));
    return change < Infinity ? change : null;
  };
  return {
    unit: "m",
    cuts: [
      ...knots,
      ...motion.relations.flatMap((relation) => [relation.interval.start, relation.interval.end]),
    ],
    read: (second, side) => measure(second, side, false),
    enclose,
    findings: () => distinctFindings(collected),
    proof: {
      knots: [],
      rates: (start, end) => {
        const pairing = a.carried || b.carried ? pairingAt(start, "right") : first;
        if ("type" in pairing) return null;
        if (areStill(context, pairing.frames, { start, end })) return new Float64Array(5);
        const speed: number | null = boundChange(pairing, start, end);
        return speed === null ? null : Float64Array.of(0, speed, Infinity, Infinity, Infinity);
      },
      travel: (start, end, span) => {
        const pairing = a.carried || b.carried ? pairingAt(start, "right") : first;
        if ("type" in pairing || !pairing.convex()) return null;
        return boundChange(pairing, start, end, span);
      },
    },
  };
}

/** One pair of groups that stay what they are between two edges of relations. */
interface IPairing {
  readonly reader: AutoMoviePhysicsClearance.Reader;
  readonly choose: ReturnType<typeof nearestPairs> | null;
  readonly pairs: readonly AutoMoviePhysicsClearanceProof.IPair[];
  readonly frames: readonly IAutoMovieResolvedFrameFixed[];
  /** Whether every pair admits a signed convex separation bound. */
  readonly convex: () => boolean;
  /** Farthest sphere centre or, for a displacement bound, farthest point of a bounded solid. */
  readonly arm: (index: number, displacement: boolean) => number;
  readonly player: IFramePlayer;

  /** For containment only, the alternative enclosing links for each inner link. */
  readonly groups: readonly (readonly number[])[] | null;
}

function pairLinks(
  context: IMeasureContext,
  a: readonly ISetLink[],
  b: readonly ISetLink[],
  inside: boolean,
  multiple: boolean,
  collected: StagedFinding[],
): IPairing | IMeasureOpen {
  if (a.length === 0 || b.length === 0)
    return { type: "open", missing: "solids of a group", halve: false };
  const all: readonly ISetLink[] = [...a, ...b];
  // Each link stands for itself, because a pair names two of them.
  const prepared = (context.prepareSolids ?? AutoMoviePhysicsClearancePreparing.prepare)(
    {
      links: all.map(({ solids }) => ({ parent: -1, line: null, solids })),
    },
  );
  const prepFindings = findingsOf(prepared);
  if (prepFindings.length > 0) collected.push(...prepFindings);
  if (!prepared.success) return openMeasure(prepared);
  const pairs: AutoMoviePhysicsClearanceProof.IPair[] = [];
  const groups: number[][] | null = inside ? [] : null;
  for (const [one, from] of a.entries()) {
    const group: number[] = [];
    for (const [other, to] of b.entries()) {
      if (from.body === to.body && from.link === to.link) continue;
      if (inside) group.push(pairs.length);
      pairs.push({
        type: inside ? "inside" : "apart",
        a: one,
        b: a.length + other,
        gap: 0,
      });
    }
    groups?.push(group);
  }
  if (pairs.length === 0 || groups?.some((group) => group.length === 0))
    return { type: "open", missing: "two links between which there is a distance", halve: false };
  const frames: readonly IAutoMovieResolvedFrameFixed[] = all.map(
    ({ body, link }) => ({
      type: "fixed",
      body,
      link,
      site: -1,
      transform: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    }),
  );
  const bodies = prepared.value;
  // A passage, point read or pure translation needs no rotational
  // radius. Compute it only when a trace asks about a spinning link.
  const arms = new Map<number, number>();
  const sizes = new Map<number, number>();
  let convex: boolean | undefined;
  const arm = (index: number, displacement: boolean): number => {
    if (displacement && sizes.has(index)) return sizes.get(index)!;
    const known = arms.get(index);
    if (known !== undefined && (!displacement || known !== Infinity)) return known;
    let radius = 0;
    for (const solid of all[index]!.solids) {
      if (solid.kind !== "sphere") {
        if (displacement) {
          const { balls, cores } = bodies;
          const at = 4 * index;
          let allowance = 0;
          for (const core of cores[index]!) allowance = Math.max(allowance, core!.tolerance);
          const size = (Math.abs(balls[at]!) + Math.abs(balls[at + 1]!) +
            Math.abs(balls[at + 2]!) + balls[at + 3]! + allowance) * (1 + BOUND_ROUNDING);
          sizes.set(index, size);
          return size;
        }
        radius = Infinity;
        break;
      }
      radius = Math.max(radius, AutoMovieGeometryVector3.length(solid.transform.position));
    }
    arms.set(index, radius);
    return radius;
  };
  return {
    reader: multiple
      ? AutoMoviePhysicsClearance.prepare({ bodies, pairs })
      : (places) =>
          AutoMoviePhysicsClearanceReading.read({ bodies, pairs, places }),
    choose: multiple && !inside && pairs.length > 1
      ? nearestPairs(bodies, pairs)
      : null,
    pairs,
    frames,
    convex: () => {
      convex ??= !inside && bodies.cores.every((row, i) =>
        !bodies.faults[i] && row.length > 0 && !row.includes(null));
      return convex;
    },
    arm,
    player: prepareFramePlayer(context, frames),
    groups,
  };
}

function remapSelectionFindings(
  findings: readonly StagedFinding[],
  selected: readonly number[] | undefined,
): readonly StagedFinding[] {
  if (!selected || findings.length === 0) return findings;
  return findings.map((finding) => {
    if (finding.segments[0] !== "pairs" || typeof finding.segments[1] !== "number")
      return finding;
    const from = finding.segments[1];
    const to = selected[from];
    if (to === undefined || to === from) return finding;
    const segments = finding.segments.slice();
    segments[1] = to;
    const reason = finding.reason
      .replace(`Pair ${from} `, `Pair ${to} `)
      .replace(`of pair ${from} `, `of pair ${to} `);
    return { ...finding, segments, reason };
  });
}

function bestAvailableWitness(
  readings: readonly (AutoMoviePhysicsClearanceReading.IReading | null)[],
  groups: readonly (readonly number[])[] | null,
): IMeasureOpen["witness"] | undefined {
  let witness: IMeasureOpen["witness"] | undefined;
  if (groups === null) {
    for (let pair = 0; pair < readings.length; ++pair) {
      const one = readings[pair];
      if (!one) continue;
      if (!witness || one.distance < witness.distance)
        witness = { distance: one.distance, pair, exact: one.exact };
    }
    return witness;
  }
  for (const group of groups) {
    let best: IMeasureOpen["witness"] | undefined;
    let complete = true;
    for (const pair of group) {
      const one = readings[pair];
      if (!one) {
        complete = false;
        continue;
      }
      if (!best || one.distance > best.distance)
        best = { distance: one.distance, pair, exact: one.exact };
    }
    if (complete && best && (!witness || best.distance < witness.distance))
      witness = best;
  }
  return witness;
}
