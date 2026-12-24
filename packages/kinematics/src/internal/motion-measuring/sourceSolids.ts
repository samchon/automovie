import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedSet,
} from "@automovie/interface";
import {
  AutoMoviePhysicsClearancePreparing,
  AutoMoviePhysicsClearanceReading,
  type AutoMoviePhysicsClearanceProof,
} from "@automovie/physics";

import { AutoMovieKinematicsFrameVariation } from "../../services/AutoMovieKinematicsFrameVariation";
import type { IFramePlayer } from "./IFramePlayer";
import type { IMeasureContext } from "./IMeasureContext";
import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureRange } from "./IMeasureRange";
import type { IMeasureSource } from "./IMeasureSource";
import type { ISetLink } from "./ISetLink";
import { carriedBodies } from "./carriedBodies";
import { cutFrames } from "./cutFrames";
import { openMeasure } from "./openMeasure";
import { prepareFramePlayer } from "./prepareFramePlayer";
import { rangeOf } from "./rangeOf";
import { sampleMeasure } from "./sampleMeasure";
import { setLinks } from "./setLinks";
import { speedRange } from "./speedRange";

/**
 * The least distance between two groups of solids, or how far one stays inside the other.
 *
 * Between two readings the distance of a pair changes by no more than the points of one
 * link move as seen from the other one, so both ends bound it. A link that shall be inside
 * several others is as far inside as in the best of them, which is a lower bound where they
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
    );
    known.set(key, made);
    return made;
  };
  const measureAt = (
    { bodies, pairs, frames, player }: IPairing,
    second: number,
    side: AutoMovieCompilerSide,
  ): IDistances | IMeasureOpen => {
    const placed = player.place(frames, second, side);
    if ("type" in placed) return placed;
    const places: Float64Array = Float64Array.from(
      placed.flatMap(({ at: { position: p, rotation: q } }) => [
        p.x,
        p.y,
        p.z,
        q.x,
        q.y,
        q.z,
        q.w,
      ]),
    );
    const read = AutoMoviePhysicsClearanceReading.read({
      bodies,
      pairs,
      places,
    });
    return read.success
      ? {
          values: read.value.map(({ distance }) => distance),
          exact: read.value.every(({ exact }) => exact),
        }
      : openMeasure(read);
  };
  const together = (
    groups: IPairing["groups"],
    values: readonly number[],
  ): number =>
    Math.min(
      ...groups.map((group) => Math.max(...group.map((pair) => values[pair]!))),
    );
  const read = (
    second: number,
    side: AutoMovieCompilerSide,
  ): IMeasureRange | IMeasureOpen => {
    const pairing = pairingAt(second, side);
    if ("type" in pairing) return pairing;
    const found: IDistances | IMeasureOpen = measureAt(pairing, second, side);
    if ("type" in found) return found;
    const value: number = together(pairing.groups, found.values);
    return rangeOf(
      { least: value, most: value, first: value, last: value },
      found.exact ? "proof" : "samples",
    );
  };
  const first = pairingAt(interval.start, "right");
  const knots: readonly number[] = "type" in first
    ? []
    : first.pairs.flatMap((pair) =>
        cutFrames(
          motion,
          first.frames[pair.b]!,
          first.frames[pair.a]!,
          interval,
        ),
      );
  return {
    unit: "m",
    cuts: [
      ...knots,
      ...motion.relations.flatMap((relation) => [relation.interval.start, relation.interval.end]),
    ],
    enclose: (start, end) => {
      const pairing = pairingAt(start, "right");
      if ("type" in pairing) return pairing;
      const { bodies, frames, pairs, groups } = pairing;
      const [begin, last] = [
        measureAt(pairing, start, "right"),
        measureAt(pairing, end, "left"),
      ];
      if ("type" in begin) return begin;
      if ("type" in last) return last;
      const ranges = pairs.map((pair, index) => {
        const bound = AutoMovieKinematicsFrameVariation.bound({
          staging,
          pieces: context.pieces,
          frame: frames[pair.a]!,
          in: frames[pair.b]!,
          interval: { start, end },
        });
        if (!bound.success) return null;
        const [x, y, z, radius] = bodies.balls.subarray(
          4 * pair.a,
          4 * pair.a + 4,
        );
        const arm: number = Math.sqrt(x! ** 2 + y! ** 2 + z! ** 2) + radius!;
        return speedRange(
          begin.values[index]!,
          last.values[index]!,
          (bound.value.place[0]! + arm * bound.value.axes[0]!) * (end - start),
        );
      });
      if (!ranges.every((range) => range !== null && range[1] < Infinity))
        return sampleMeasure(read, start, end, null);
      return rangeOf(
        {
          least: together(
            groups,
            ranges.map((range) => range![0]),
          ),
          most: together(
            groups,
            ranges.map((range) => range![1]),
          ),
          first: together(groups, begin.values),
          last: together(groups, last.values),
        },
        begin.exact && last.exact ? "proof" : "samples",
      );
    },
    read,
  };
}

/** One pair of groups that stay what they are between two edges of relations. */
interface IPairing {
  readonly bodies: AutoMoviePhysicsClearancePreparing.IPrepared;
  readonly pairs: readonly AutoMoviePhysicsClearanceProof.IPair[];
  readonly frames: readonly IAutoMovieResolvedFrameFixed[];
  readonly player: IFramePlayer;

  /** Pairs whose greatest distance counts together: those that ask one solid to be inside of several. */
  readonly groups: readonly (readonly number[])[];
}

/** The distances of the pairs of a pairing at one second. */
interface IDistances {
  readonly values: readonly number[];
  readonly exact: boolean;
}

function pairLinks(
  context: IMeasureContext,
  a: readonly ISetLink[],
  b: readonly ISetLink[],
  inside: boolean,
): IPairing | IMeasureOpen {
  if (a.length === 0 || b.length === 0)
    return { type: "open", missing: "solids of a group", halve: false };
  const all: readonly ISetLink[] = [...a, ...b];
  // Each link stands for itself, because the way of one as seen from the other is bounded whole.
  const prepared = AutoMoviePhysicsClearancePreparing.prepare({
    links: all.map(({ solids }) => ({ parent: -1, line: null, solids })),
  });
  if (!prepared.success) return openMeasure(prepared);
  const pairs: AutoMoviePhysicsClearanceProof.IPair[] = [];
  const groups: number[][] = [];
  for (const [one, from] of a.entries()) {
    const group: number[] = [];
    for (const [other, to] of b.entries()) {
      if (from.body === to.body && from.link === to.link) continue;
      group.push(pairs.length);
      pairs.push({
        type: inside ? "inside" : "apart",
        a: one,
        b: a.length + other,
        gap: 0,
      });
    }
    if (inside) groups.push(group);
    else groups.push(...group.map((pair) => [pair]));
  }
  if (pairs.length === 0 || groups.some((group) => group.length === 0))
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
  return {
    bodies: prepared.value,
    pairs,
    frames,
    player: prepareFramePlayer(context, frames),
    groups,
  };
}
