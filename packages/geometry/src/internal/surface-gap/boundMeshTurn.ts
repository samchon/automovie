import type { IAutoMovieVector3 } from "@automovie/interface";

import { ceilLog2Binary64 } from "../binary64/binary64Operations/ceilLog2Binary64";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { length } from "../vectors/vector3/length";
import { scale } from "../vectors/vector3/scale";
import { subtract } from "../vectors/vector3/subtract";
import type { ISurfaceCarrier } from "./ISurfaceCarrier";
import type { ISurfaceGapBody } from "./ISurfaceGapBody";
import type { ISurfaceGapTurn } from "./ISurfaceGapTurn";
import type { ISurfaceGapTurnChange } from "./ISurfaceGapTurnChange";
import type { ISurfaceVisit } from "./ISurfaceVisit";
import type { ISurfaceWay } from "./ISurfaceWay";
import type { ISurfaceWayPart } from "./ISurfaceWayPart";
import { boundGroundTurn } from "./boundGroundTurn";
import { compareCarriers } from "./compareCarriers";
import { contendCarriers } from "./contendCarriers";
import { differCarriers } from "./differCarriers";
import { farthestOnCarrier } from "./farthestOnCarrier";
import { holdsCorners } from "./holdsCorners";
import { isInnerFeature } from "./isInnerFeature";
import { leanOfCarrier } from "./leanOfCarrier";
import { listSurfaceCarriers } from "./listSurfaceCarriers";
import { nearestOnCarrier } from "./nearestOnCarrier";
import { spanBelow } from "./spanBelow";
import { squareOfCarrier } from "./squareOfCarrier";
import { walkWayTriangles } from "./walkWayTriangles";

/**
 * Bound how the nearest normal of triangles turns along a way that stays beside a straight one.
 *
 * The straight way is followed from one nearest feature to the next. Each stays until the way leaves the part
 * of space over it, or until another is nearer by more than all rounding. On the way so far nothing is
 * nearer than it by more than that. The distance changes by no more than the place moves. So a tree walk
 * within its distance and twice what the true way lies beside finds everything that can be the nearest to any
 * place there, and {@link contendCarriers} gives the shares.
 *
 * Whatever can be the nearest counts for `turn`, also where it only comes as near and goes away again. On the
 * straight way an edge or a corner of the face that holds the nearest place is left out, because it is never
 * nearer than that face. Beside it, one is left out that lies inside of one plane. So level triangles beside each
 * other give no turn beyond rounding.
 *
 * Another feature is one whose vector to the centre differs by more than a tie within rounding can hide.
 * Two triangles in one plane are thus one feature.
 *
 * @param from Centre of the ball at the begin, in the frame of the triangles.
 * @param error Metres by which rounding may put both ends off.
 * @param beside Metres by which the true centre may lie beside the straight way at any share.
 */
export function boundMeshTurn(
  body: ISurfaceGapBody,
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  error: number,
  beside: number,
): ISurfaceGapTurn {
  const step: IAutoMovieVector3 = subtract(to, from);
  const long: number = length(step);
  // The end of a wall counts as an edge within three times what the way may lie beside.
  const lowest: number = Math.min(from.y, to.y) - 4 * beside;
  // The walls of a ground end as far below a way under their stated end as the way is, so never beside it.
  const floor: number = body.floor === null || lowest >= body.floor ? body.floor ?? 0 : 2 * lowest - body.floor;
  const room: number = 1 + 8 * Number.EPSILON;
  let way: ISurfaceWay = { begin: from, step, error, beside, unit: 1 };

  const asked: ISurfaceWayPart = { first: 0, last: 0, reach: Infinity };
  approach();
  way = { ...way, unit: powerOfTwo(Math.max(-1000, Math.min(1000, ceilLog2Binary64(Math.max(long, asked.reach))))) };
  /** Units by which the true centre may lie beside the straight way. */
  const off: number = (beside / way.unit) * room;
  const origin: ISurfaceCarrier | null = chooseBegin();
  if (origin === null || length(origin.start) <= touching(origin))
    return {
      normal: null, turn: Math.PI, alone: { from: 0, to: 0, turn: 0 }, change: { type: "surface", by: null },
      least: 0, most: (asked.reach + long + beside) * room, ground: null,
    };

  const visits: ISurfaceVisit[] = [];
  const lost: number | null = follow(origin);
  return conclude(origin);

  /** Bring the reach down to a bound of the distance at the begin. */
  function approach(): void {
    const read = (one: ISurfaceCarrier): void => {
      if (one.from <= 0 && one.to >= 0) asked.reach = Math.min(asked.reach, length(one.start) + 4 * one.error);
    };
    // Begin with a near leaf, so that the walk over all others ends early.
    walk(read, true);
    walk(read);
  }

  /** The feature that stays the nearest behind the begin. */
  function chooseBegin(): ISurfaceCarrier | null {
    const near: ISurfaceCarrier[] = [];
    walk((one) => {
      if (one.from <= 0 && one.to >= 0) near.push(one);
    });
    let nearest: ISurfaceCarrier | null = null;
    for (const one of near)
      if (nearest === null || length(one.start) < length(nearest.start)) nearest = one;
    return nearest && (choose(near, 0, nearest, null) ?? nearest);
  }

  /**
   * Follow the nearest features over the whole way into `visits`.
   *
   * @returns The share behind which nothing is known, or `null` when the whole way is.
   */
  function follow(begin: ISurfaceCarrier): number | null {
    let current: ISurfaceCarrier = begin;
    asked.first = 0;
    // Two features change places twice at most. More steps than features by far would mean no progress.
    for (let left: number = 4 * body.corners.length; left > 0; --left) {
      asked.last = Math.min(1, current.to);
      let next = null as ISurfaceCarrier | null;
      const near: ISurfaceCarrier[] = [];
      const others: ISurfaceVisit[] = [];
      const shorten = (): void => {
        asked.reach = (farthestOnCarrier(current, asked.first, asked.last) + 4 * current.error + 2 * off) * way.unit * room;
      };
      shorten();
      walk((one) => {
        const spans = contendCarriers(one, current, asked.first, asked.last, off);
        if (spans.length === 0) return;
        near.push(one);
        if (holdsCorners(current.corners, one.corners) && (beside === 0 || one.corners.length === current.corners.length))
          return;
        for (const [from, to] of spans) others.push({ one, from, to, isSure: false });
        const nearer = compareCarriers(one, current, asked.first, asked.last, true);
        if (nearer === null || nearer[0] >= asked.last) return;
        asked.last = nearer[0];
        next = one;
        shorten();
      });
      const { first, last } = asked;
      visits.push({ one: current, from: first, to: last, isSure: true });
      const faces: readonly ISurfaceCarrier[] = beside === 0
        ? []
        : [current, ...near].filter(({ corners }) => corners.length === 9);
      for (const other of others) {
        const end: number = Math.min(other.to, last);
        if (other.from > end) continue;
        if (beside > 0 && other.one.corners.length < 9 && isInnerFeature(other.one, faces, other.from, end)) continue;
        visits.push({ ...other, to: end });
      }
      if (last >= 1) return null;
      const after: ISurfaceCarrier | null = next ?? choose(near, last, current, begin);
      if (after === null) return last;
      current = after;
      asked.first = last;
    }
    return asked.first;
  }

  function conclude(begin: ISurfaceCarrier): ISurfaceGapTurn {
    const changes: IChange[] = [];
    let touch: number = Infinity;
    let least: number = Infinity;
    let most: number = 0;
    for (const { one, from, to, isSure } of visits) {
      const differs = differCarriers(one, begin, from, to);
      if (differs !== null)
        changes.push({ from: differs[0], to: differs[1], type: differs[0] > from ? "bend" : "jump" });
      const [square, half, constant] = squareOfCarrier(one);
      const near: number = touching(one) + off;
      const touches = spanBelow(square, half, constant - near * near, from, to);
      if (touches !== null) touch = Math.min(touch, touches[0]);
      least = Math.min(least, nearestOnCarrier(one, from, to) - 4 * one.error - off);
      if (isSure) most = Math.max(most, farthestOnCarrier(one, from, to) + 4 * one.error + off);
    }
    changes.sort((a, b) => a.from - b.from);

    let [free, end]: [number, number] = [0, 1];
    let type: ISurfaceGapTurnChange["type"] | null = null;
    for (const change of changes) {
      if (change.from > free) {
        end = change.from;
        type = change.type;
        break;
      }
      free = Math.max(free, change.to);
    }
    // A tie that lasts to the end leaves no part to one feature.
    if (free >= 1) {
      end = 0;
      type = "jump";
    }
    if (lost !== null && lost <= end) {
      end = lost;
      type = "open";
    }
    if (touch <= end) {
      end = touch;
      type = "surface";
    }
    free = Math.min(free, end);
    const turn: number = lost === null ? turnOver(begin, 0, 1, false) : Math.PI;
    return {
      normal: scale(begin.start, 1 / length(begin.start)),
      turn,
      alone: { from: free, to: end, turn: turnOver(begin, free, end, true) },
      change: type === null ? null : { type, by: type === "bend" || type === "jump" ? endOf(begin, end) : null },
      least: lost === null ? Math.max(0, least) * way.unit / room : 0,
      most: lost === null ? most * way.unit * room : (asked.reach + long + beside) * room,
      ground: groundOver(begin, turn),
    };
  }

  /** The first share from another on at which nothing that can be the nearest is the feature of the begin. */
  function endOf(begin: ISurfaceCarrier, share: number): number | null {
    const alike: readonly (readonly [number, number])[] = visits
      .flatMap(({ one, from, to }) => {
        const span = differCarriers(one, begin, from, to, true);
        return span ? [span] : [];
      })
      .sort((a, b) => a[0] - b[0]);
    let end: number = share;
    for (const [from, to] of alike) {
      if (from > end) break;
      end = Math.max(end, to);
    }
    return end < (lost ?? 1) ? end : null;
  }

  function groundOver(begin: ISurfaceCarrier, turn: number): number | null {
    if (lost !== null) return null;
    if (body.spread > 0) return boundGroundTurn(body, floor, way, visits, begin);
    return turn < Math.PI ? turn : null;
  }

  /** The greatest angle from the normal of the begin to all that can be the nearest between two shares. */
  function turnOver(begin: ISurfaceCarrier, from: number, to: number, isAlone: boolean): number {
    let turn: number = 0;
    for (const visit of visits) {
      const [a, b] = [Math.max(from, visit.from), Math.min(to, visit.to)];
      if (a > b) continue;
      // What differs meets the part of one feature alone only at its ends, and is no part of that feature.
      if (isAlone && a === b && differCarriers(visit.one, begin, a, b) !== null) continue;
      turn = Math.max(turn, leanOfCarrier(visit.one, begin, a, b, off));
    }
    return turn;
  }

  /** Read each feature of all triangles that can be within reach of the asked part of the way. */
  function walk(read: (one: ISurfaceCarrier) => void, isSeed: boolean = false): void {
    walkWayTriangles(body, floor, way, asked, (corners) => {
      for (const one of listSurfaceCarriers(corners, way))
        // A far corner of a great triangle needs no roots.
        if (length(one.start) - length(one.along) - 4 * one.error <= asked.reach / way.unit) read(one);
    }, isSeed);
  }

  /**
   * Choose the feature that goes on behind a share at which several are as near.
   *
   * A face goes before its edges and an edge before its ends. Then comes what continues the feature of the
   * begin, and then what grows least. The first in the order of the triangles wins what is left.
   */
  function choose(
    near: readonly ISurfaceCarrier[],
    share: number,
    held: ISurfaceCarrier,
    begin: ISurfaceCarrier | null,
  ): ISurfaceCarrier | null {
    const going: readonly ISurfaceCarrier[] = near.filter(
      (one) => one.to > share && compareCarriers(one, held, share, share, false) !== null,
    );
    let best: { readonly one: ISurfaceCarrier; readonly rank: readonly number[] } | null = null;
    for (const one of going) {
      if (going.some(({ corners }) => corners.length > one.corners.length && holdsCorners(corners, one.corners))) continue;
      const [square, half] = squareOfCarrier(one);
      const isNew: boolean = begin !== null && differCarriers(one, begin, share, one.to) !== null;
      const rank: readonly number[] = [isNew ? 1 : 0, square * share + half, square];
      if (best === null || goesBefore(rank, best.rank)) best = { one, rank };
    }
    return best && best.one;
  }
}

/** Shares between which another feature than that of the begin can be the nearest. */
interface IChange {
  readonly from: number;
  readonly to: number;
  readonly type: "bend" | "jump";
}

function goesBefore(rank: readonly number[], other: readonly number[]): boolean {
  const at: number = rank.findIndex((value, k) => value !== other[k]);
  return at >= 0 && rank[at]! < other[at]!;
}

/** Length that is so near to nothing that rounding puts the direction off by more than about a millionth. */
function touching({ error }: ISurfaceCarrier): number {
  return powerOfTwo(20) * error;
}
