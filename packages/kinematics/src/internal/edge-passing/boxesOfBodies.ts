import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";
import type { AutoMoviePhysicsLooseGrouping } from "@automovie/physics";

import { holderLink } from "../frame-owners/holderLink";
import type { ITimed } from "../leg-solving/ITimed";
import { reachOf } from "../mass-leading/reachOf";
import { groupPieces } from "../piece-joining/groupPieces";
import { ANYWHERE } from "./ANYWHERE";
import type { IBoxed } from "./IBoxed";
import { NOWHERE } from "./NOWHERE";
import { farthestCorner } from "./farthestCorner";
import { layBoxes } from "./layBoxes";
import { roundOutward } from "./roundOutward";
import { widenBox } from "./widenBox";

/**
 * Tell in which boxes of the world a body with all its solids stays over the staging.
 *
 * Each piece of the curve of its root gives one box, wider by the reach of its joints. A held body
 * is within the box of its holder, wider by the place at which it is held. Every step rounds outward,
 * so a box bounds the pieces that are given. What a later solve does to a root is not in them, so whoever
 * reads the boxes before the solves asks again with the finished pieces. A link that has come off is in the
 * box of its body, wherever it went.
 *
 * A body is nowhere before and after it exists. While it exists and no piece tells where, it can be
 * anywhere. Gaps up to the tolerance of the clock belong to the piece beside them, because a curve
 * keeps the value of its end outside of its knots.
 *
 * @returns A reader that keeps the boxes of each body.
 */
export function boxesOfBodies(
  { passes, staging, schedule }: Pick<ITimed, "passes" | "staging" | "schedule">,
  pieces: readonly IAutoMovieResolvedPieces[],
): (body: number) => AutoMoviePhysicsLooseGrouping.IBoxes {
  let indexed: ReturnType<typeof groupPieces> | undefined;
  const known: Map<number, readonly IBoxed[]> = new Map();
  const whole: IAutoMovieMotionInterval = {
    start: schedule.phases[0]!.interval.start,
    end: schedule.phases.at(-1)!.interval.end,
  };
  const boxesOf = (body: number): readonly IBoxed[] => {
    const before: readonly IBoxed[] | undefined = known.get(body);
    if (before !== undefined) return before;
    // A body that would hold itself through others can be anywhere.
    known.set(body, [{ ...whole, box: ANYWHERE }]);
    const reach: number = reachOf(passes, staging.bodies[body]!.rig);
    indexed ??= groupPieces(pieces);
    const found: readonly IBoxed[] = (indexed.get(body) ?? [])
      .flatMap((piece): readonly IBoxed[] => {
        const { parted = [] } = piece;
        if (parted.length === 0) return placed(piece);
        // What hangs on a link goes with it, so the links around it count from its own place.
        let off: readonly number[] = NOWHERE;
        for (const { link, place } of parted) {
          const around: number = reachOf(passes, staging.bodies[body]!.rig, link);
          for (const { box } of boxesOfCurve(place, piece.interval)) off = joinBox(off, widenBox(box, around));
        }
        return placed(piece).map((one) => ({ ...one, box: joinBox(one.box, off) }));
      })
      .filter(({ start, end }) => start < end);
    const covered: readonly IBoxed[] = coverLife(body, found);
    known.set(body, covered);
    return covered;

    /** The boxes of the body by the place of its root. */
    function placed({ interval, holder, place }: IAutoMovieResolvedPieces): readonly IBoxed[] {
      if (place === null) return [{ ...interval, box: ANYWHERE }];
      const own: readonly IBoxed[] = boxesOfCurve(place, interval);
      if (holder === -1)
        return own.map((one) => ({ ...one, box: widenBox(one.box, reach) }));
      const link: ReturnType<typeof holderLink> = holderLink(staging, body, holder);
      if (link === null) return [{ ...interval, box: ANYWHERE }];
      if (link.body === -1)
        return own.map((one) => ({ ...one, box: widenBox(one.box, reach) }));
      let arm = 0;
      for (const { box } of own) arm = Math.max(arm, farthestCorner(box));
      const by: number = roundOutward(arm + reach, true);
      const holderBoxes: readonly IBoxed[] = boxesOf(link.body);
      let lo: number = 0;
      let hi: number = holderBoxes.length;
      while (lo < hi) {
        const mid: number = (lo + hi) >>> 1;
        if (holderBoxes[mid]!.end < interval.start) lo = mid + 1;
        else hi = mid;
      }
      const out: IBoxed[] = [];
      for (let i: number = lo; i < holderBoxes.length; ++i) {
        const { start, end, box } = holderBoxes[i]!;
        if (start > interval.end) break;
        if (end >= interval.start)
          out.push({
            start: Math.max(start, interval.start),
            end: Math.min(end, interval.end),
            box: widenBox(box, by),
          });
      }
      return out;
    }
  };
  /** Say for all of the life of a body where it is, also where no piece tells it. */
  const coverLife = (body: number, found: readonly IBoxed[]): readonly IBoxed[] => {
    const { from, to } = staging.bodies[body]!;
    const begin: number = Math.max(schedule.seconds[from]!, whole.start);
    const finish: number = Math.min(schedule.seconds[to]!, whole.end);
    if (begin >= finish) return found;
    const tolerance: number = staging.staging.tolerance.time;
    const covered: IBoxed[] = [];
    let until: number = begin;
    for (const one of found) {
      const gap: number = one.start - until;
      if (gap > tolerance) covered.push({ start: until, end: one.start, box: ANYWHERE });
      covered.push(gap > 0 && gap <= tolerance ? { ...one, start: until } : one);
      until = Math.max(until, one.end);
    }
    const rest: number = finish - until;
    if (rest <= 0) return covered;
    const last: IBoxed | undefined = covered.at(-1);
    if (last !== undefined && rest <= tolerance) covered[covered.length - 1] = { ...last, end: finish };
    else covered.push({ start: until, end: finish, box: ANYWHERE });
    return covered;
  };
  return (body) => layBoxes(whole, boxesOf(body));
}

/** One box for each piece of a curve of places. */
function boxesOfCurve(
  { times, coefficients, repeats }: IAutoMovieStagedCurve,
  { start, end }: IAutoMovieMotionInterval,
): readonly IBoxed[] {
  // A curve that repeats rises from pass to pass, and is bounded by nothing here.
  if (repeats !== undefined) return [{ start, end, box: ANYWHERE }];
  const last: number = times.length - 2;
  return Array.from({ length: last + 1 }, (_, piece): IBoxed => {
    const [from, to]: readonly [number, number] = [times[piece]!, times[piece + 1]!];
    const box: number[] = [0, 0, 0, 0, 0, 0];
    for (let axis: number = 0; axis < 3; ++axis) {
      const { min, max } = AutoMovieGeometryCubicPieceOperations.cubicHullBounds(coefficients, 4 * (3 * piece + axis), roundOutward(to - from, true));
      [box[axis], box[3 + axis]] = [min, max];
    }
    // Outside of its knots a curve keeps the value of its end.
    return { start: piece === 0 ? start : Math.max(from, start), end: piece === last ? end : Math.min(to, end), box };
  }).filter((one) => one.start < one.end);
}

/** The least box around two others. */
function joinBox(one: readonly number[], other: readonly number[]): readonly number[] {
  return one.map((value, at) => (at < 3 ? Math.min(value, other[at]!) : Math.max(value, other[at]!)));
}
