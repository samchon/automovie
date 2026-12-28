import type {
  IAutoMovieTransform,
} from "@automovie/interface";

import {
  asinBinary64,
  atan2Binary64,
  hypotBinary64,
} from "../binary64/binary64Operations";
import { weldDistance } from "../mesh-topology/weldDistance";
import { of } from "../rigid-transforms/transform";
import { bracketedMinimum } from "../numeric-search/bracketedSearch/bracketedMinimum";
import { bracketedRootSearch } from "../numeric-search/bracketedSearch/bracketedRootSearch";
import { findIllinoisRoot } from "../numeric-search/findIllinoisRoot";
import { prepareAxisAngle } from "../rotation/quaternion";
import type { ICoursePath } from "./ICoursePath";
import type { prepareCourseLine } from "./prepareCourseLine";

/** Place a point or a link by the distance of its middle along the pitch line. */
export function readCourseLine(
  { way, ways, closed, turns, minRadius, placeAt, pieceAt }: ReturnType<typeof prepareCourseLine>,
  link: number | undefined,
): ICoursePath {
  const about: ReturnType<typeof prepareAxisAngle> = prepareAxisAngle({
    x: 0,
    y: 1,
    z: 0,
  });
  if (link === undefined)
    return {
      length: way,
      closed,
      ways,
      at: (at): IAutoMovieTransform => {
        const on: IOnPath = placeAt(at);
        return of({ x: on.x, y: 0, z: on.z }, about(turns ? on.heading : 0));
      },
    };
  if (!(link > 0 && link < way))
    throw new RangeError(`A copy on a path of ${way} m is longer than 0 and shorter than the path`);
  const chordLength: number = link;
  const half: number = chordLength / 2;
  const wrap = (at: number): number => closed
    ? ((at % way) + way) % way
    : Math.min(way, Math.max(0, at));
  const fineStep: number = Math.max(
    chordLength / 64,
    minRadius < Infinity ? Math.min(half, minRadius * 0.25) : half,
  );
  // Bound chord size (<= 0.2% <= 0.5%) and arc-offset delta (<= 0.4% <= 0.5% midpoint and <= 0.23 deg <= 0.5 deg heading)
  // relative to the link's own local length `chordLength`.
  const chordTolerance: number = CHORD_SHARE * chordLength;
  const deltaTolerance: number = DELTA_SHARE * chordLength;
  return {
    length: way,
    closed,
    // The link turns otherwise wherever one of its ends does.
    ways: [...new Set([0, way, ...ways.flatMap((at) => [wrap(at - half), wrap(at + half)])])].sort((
      a,
      b,
    ) => a - b),
    at: (at): IAutoMovieTransform => {
      const { back, front } = chordEnds(at);
      const [dx, dz] = [front.x - back.x, front.z - back.z];
      return of(
        { x: (back.x + front.x) / 2, y: 0, z: (back.z + front.z) / 2 },
        // Where the path crosses itself at both ends, the link lies along it.
        about(!turns ? 0 : hypotBinary64(dx, dz) > weldDistance(way) ? (atan2Binary64(dx, dz) * 180) / Math.PI : placeAt(at).heading),
      );
    },
  };

  /**
   * Find symmetric path points `(at - delta, at + delta)` separated by exact chord
   * length `chordLength`. With both ends on one straight or on one arc the distance has a
   * closed form. Beside a joint of two pieces the ends lie a little farther along than half the
   * chord, so Newton steps from there find them. Where the chord does not grow along these
   * steps, the first crossing of its length is bracketed and searched in the bracket.
   */
  function chordEnds(
    at: number,
  ): { readonly back: IOnPath; readonly front: IOnPath } {
    const sample = (pos: number): IOnPath => placeAt(closed ? wrap(pos) : pos);
    const pair = (delta: number): {
      readonly back: IOnPath;
      readonly front: IOnPath;
      readonly distance: number;
    } => {
      const back: IOnPath = sample(at - delta);
      const front: IOnPath = sample(at + delta);
      return {
        back,
        front,
        distance: hypotBinary64(front.x - back.x, front.z - back.z),
      };
    };
    const middle: number = closed ? wrap(at) : at;
    const { radius, way: from, length } = pieceAt(middle);
    if (radius > half) {
      const delta: number = radius * asinBinary64(half / radius);
      if (middle - delta >= from && middle + delta <= from + length)
        return pair(delta);
    }
    const growthOf = (
      sample: { readonly back: IOnPath; readonly front: IOnPath; readonly distance: number },
    ): number =>
      sample.distance > 0
        ? ((sample.front.x - sample.back.x) * (sample.back.sine + sample.front.sine) +
            (sample.front.z - sample.back.z) * (sample.back.cosine + sample.front.cosine)) /
          sample.distance
        : 0;
    const withinPolicy = (
      sample: { readonly back: IOnPath; readonly front: IOnPath; readonly distance: number },
      growth: number,
    ): boolean => {
      const gap: number = Math.abs(sample.distance - chordLength);
      return gap <= chordTolerance && (gap === 0 || (growth > 0 && gap <= deltaTolerance * growth));
    };
    const initial = pair(half);
    const initialGrowth: number = growthOf(initial);
    if (withinPolicy(initial, initialGrowth)) return initial;
    const limit: number = closed
      ? way / 2
      : Math.max(way, Math.abs(at)) + chordLength;
    if (initial.distance > chordLength) return initial;

    let near = initial;
    let growth: number = initialGrowth;
    let reach: number = half;
    for (let round: number = 0; round < NEWTON_ROUNDS; ++round) {
      if (!(growth > 0)) break;
      reach += (chordLength - near.distance) / growth;
      if (!(reach >= half && reach <= half + fineStep)) break;
      near = pair(reach);
      growth = growthOf(near);
      if (withinPolicy(near, growth)) return near;
    }

    const start: IChordAt = { ...initial, delta: half };
    let [before, last]: [IChordAt, IChordAt] = [start, start];
    let step: number = fineStep;
    for (let steps: number = 1; last.delta < limit; ++steps) {
      // Each end goes one metre for a metre of the path, so the chord grows by two at most and no
      // crossing lies within half of what it lacks.
      const next: IChordAt = chordAt(Math.min(
        limit,
        last.delta + Math.max(step, (chordLength - last.distance) / 2),
      ));
      if (next.distance >= chordLength) return cross(last, next);
      if (next.distance < last.distance) {
        const peak: IChordAt = peakBetween(before, last, next);
        if (peak.distance >= chordLength) return cross(before, peak);
      }
      [before, last] = [last, next];
      if (steps >= 16) step = Math.min(half, step * 2);
    }
    return initial;

    function chordAt(delta: number): IChordAt {
      return { ...pair(delta), delta };
    }

    /** The ends where the chord comes to its length between a shorter and a longer one. */
    function cross(short: IChordAt, long: IChordAt): IChordAt {
      if (
        Math.abs(long.distance - chordLength) <= chordTolerance &&
        long.delta - short.delta <= deltaTolerance
      )
        return long;
      let lo: IChordAt = short;
      let hi: IChordAt = long;
      let lastEval: IChordAt = long;
      const primary = bracketedRootSearch(
        (delta) => {
          if (delta === short.delta) return short.distance - chordLength;
          if (delta === long.delta) return long.distance - chordLength;
          const sampled: IChordAt = chordAt(delta);
          lastEval = sampled;
          const miss: number = sampled.distance - chordLength;
          if (miss < 0) lo = sampled;
          else hi = sampled;
          return Math.abs(miss) <= chordTolerance && hi.delta - lo.delta <= deltaTolerance
            ? 0
            : miss;
        },
        short.delta,
        long.delta,
        deltaTolerance,
        SEARCHES,
      );
      const primaryAt: number = primary.success ? primary.value : primary.value.at;
      const found: IChordAt =
        primaryAt === short.delta
          ? short
          : primaryAt === long.delta
            ? long
            : lastEval.delta === primaryAt
              ? lastEval
              : chordAt(primaryAt);
      if (Math.abs(found.distance - chordLength) <= chordTolerance || hi.delta <= lo.delta)
        return found;
      let read: IChordAt = hi;
      const at: number | null = findIllinoisRoot(
        (delta) => {
          if (delta === lo.delta) return lo.distance - chordLength;
          read = delta === hi.delta ? hi : chordAt(delta);
          return read.distance - chordLength;
        },
        lo.delta,
        hi.delta,
        chordTolerance,
        SEARCHES,
      );
      return at === lo.delta ? lo : read;
    }

    /** The longest chord about the middle one of three, or the first one found that is long enough. */
    function peakBetween(from: IChordAt, middle: IChordAt, to: IChordAt): IChordAt {
      let best: IChordAt = middle;
      bracketedMinimum(
        (delta) => {
          // A chord that is long enough ends the search, so no other one is read.
          if (best.distance < chordLength) {
            const tried: IChordAt = chordAt(delta);
            if (tried.distance <= best.distance) return -tried.distance;
            best = tried;
          }
          return -best.distance;
        },
        from.delta,
        to.delta,
        (to.delta - from.delta) * PEAK,
        SEARCHES,
      );
      return best;
    }
  }
}

/** A chord with its two ends, by the way of each from its middle. */
interface IChordAt {
  readonly delta: number;
  readonly distance: number;
  readonly back: IOnPath;
  readonly front: IOnPath;
}

type IOnPath = ReturnType<ReturnType<typeof prepareCourseLine>["placeAt"]>;

/** Readings after which a bracket has no number left in it. */
const SEARCHES: number = 56;

/** Relative chord-length error tolerance against `chordLength` (0.2% <= 0.5% policy limit). */
const CHORD_SHARE: number = 0.002;

/**
 * Relative arc-offset tolerance against `chordLength` (0.4% <= 0.5% midpoint position limit,
 * keeping shortest heading error <= 2 * asin(0.002) = 0.23 deg <= 0.5 deg).
 */
const DELTA_SHARE: number = 0.004;

/** Share of its bracket to which the longest chord is placed, whose length changes by the square of it. */
const PEAK: number = 1e-3;

/**
 * Greatest number of Newton steps beside a joint. Each squares the share that is left, so a
 * tenth of the chord falls below its tolerance in four.
 */
const NEWTON_ROUNDS: number = 8;
