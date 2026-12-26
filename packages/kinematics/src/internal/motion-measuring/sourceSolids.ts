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

import type { IFramePlayer } from "./IFramePlayer";
import type { IMeasureContext } from "./IMeasureContext";
import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureRange } from "./IMeasureRange";
import type { IMeasureSource } from "./IMeasureSource";
import type { ISetLink } from "./ISetLink";
import { carriedBodies } from "./carriedBodies";
import { cutFrames } from "./cutFrames";
import { nearestPairs } from "./nearestPairs";
import { openMeasure } from "./openMeasure";
import { prepareFramePlayer } from "./prepareFramePlayer";
import { rangeOf } from "./rangeOf";
import { sampleMeasure } from "./sampleMeasure";
import { setLinks } from "./setLinks";

/**
 * The least distance between two groups of solids, or how far one stays inside the other.
 *
 * It is read at single seconds, so its answer over a time is one by samples. A link that shall be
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
    if ("type" in placed) return placed;
    const places = new Float64Array(7 * placed.length);
    for (const [index, { at: { position: p, rotation: q } }] of placed.entries()) {
      places.set([p.x, p.y, p.z, q.x, q.y, q.z, q.w], 7 * index);
    }
    // At a single instant the proof depends on the exactness of every pair.
    const selected = sampled && choose ? choose(placed.map(({ at }) => at)) : undefined;
    let read = reader(places, undefined, selected);
    // Errors refer to positions in the request. Preserve those of the full list.
    if (!read.success && selected) read = reader(places);
    if (!read.success) return openMeasure(read);
    let value = Infinity;
    if (groups === null) {
      for (const { distance } of read.value) value = Math.min(value, distance);
    } else {
      for (const group of groups) {
        let best = -Infinity;
        for (const pair of group) best = Math.max(best, read.value[pair]!.distance);
        value = Math.min(value, best);
      }
    }
    return rangeOf(
      { least: value, most: value, first: value, last: value },
      !sampled && read.value.every(({ exact }) => exact) ? "proof" : "samples",
    );
  };
  // The bound, its subdivisions and the least distance ask for many of the
  // same observations. The two sides of a knot need separate readings.
  const samples = new Map<string, IMeasureRange | IMeasureOpen>();
  const sample = (second: number, side: AutoMovieCompilerSide): IMeasureRange | IMeasureOpen => {
    const key = `${side}:${Object.is(second, -0) ? "-0" : second}`;
    const prior = samples.get(key);
    if (prior) return prior;
    const found = measure(second, side, true);
    samples.set(key, found);
    return found;
  };
  const knots = new Set<number>();
  if (!("type" in first)) {
    const covered = new Set<number>();
    for (const pair of first.pairs) {
      const from = first.frames[pair.b]!;
      const to = first.frames[pair.a]!;
      // Different bodies contribute independent chains. On the same body
      // the common prefix cancels and the cuts depend on both endpoints.
      if (from.body !== to.body) {
        if (covered.has(pair.a) && covered.has(pair.b)) continue;
        covered.add(pair.a);
        covered.add(pair.b);
      }
      for (const cut of cutFrames(motion, from, to, interval)) knots.add(cut);
    }
  }
  return {
    unit: "m",
    cuts: [
      ...knots,
      ...motion.relations.flatMap((relation) => [relation.interval.start, relation.interval.end]),
    ],
    read: (second, side) => measure(second, side, false),
    enclose: (start, end) => sampleMeasure(sample, start, end, null),
  };
}

/** One pair of groups that stay what they are between two edges of relations. */
interface IPairing {
  readonly reader: AutoMoviePhysicsClearance.Reader;
  readonly choose: ReturnType<typeof nearestPairs> | null;
  readonly pairs: readonly AutoMoviePhysicsClearanceProof.IPair[];
  readonly frames: readonly IAutoMovieResolvedFrameFixed[];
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
): IPairing | IMeasureOpen {
  if (a.length === 0 || b.length === 0)
    return { type: "open", missing: "solids of a group", halve: false };
  const all: readonly ISetLink[] = [...a, ...b];
  // Each link stands for itself, because a pair names two of them.
  const prepared = AutoMoviePhysicsClearancePreparing.prepare({
    links: all.map(({ solids }) => ({ parent: -1, line: null, solids })),
  });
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
  return {
    reader: multiple
      ? AutoMoviePhysicsClearance.prepare({ bodies, pairs })
      : (places) => AutoMoviePhysicsClearanceReading.read({ bodies, pairs, places }),
    choose: multiple && !inside && pairs.length > 1 ? nearestPairs(bodies, pairs) : null,
    pairs,
    frames,
    player: prepareFramePlayer(context, frames),
    groups,
  };
}
