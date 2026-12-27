import { AutoMovieGeometryCubicPieceOperations as Cubic } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { nextCurveKnot } from "../curve-writing/nextCurveKnot";
import type { IMoving } from "../frame-moving/IMoving";
import { frameMotion } from "../frame-moving/frameMotion";
import { relativeMotion } from "../frame-moving/relativeMotion";
import { bodiesRead } from "../frame-owners/bodiesRead";
import { holderLink } from "../frame-owners/holderLink";
import type { ITimed } from "../leg-solving/ITimed";
import type { IEdgeLift } from "./IEdgeLift";

/**
 * Find the lowest place of a frame between the two seconds at which it has the heights of both contacts.
 *
 * It is low where it lies under both heights, so a step on another level keeps to the nearer one.
 * Solved seconds between are read first. Elsewhere the cubic through the heights and speeds of two
 * neighbours tells where to look, and their middle where that one does not turn.
 *
 * @param below The movement without any lift, from which the height of the answer is counted.
 * @param lifted The movement with the lifts.
 * @param pair The lift behind the first contact and the one before the second.
 * @param solved Solved seconds. Those between both lifts count.
 */
export function findLowBetween(
  timed: ITimed,
  below: readonly IAutoMovieResolvedPieces[],
  lifted: readonly IAutoMovieResolvedPieces[],
  pair: readonly [first: IEdgeLift, second: IEdgeLift],
  solved: readonly number[],
): IAutoMovieStagingResult<ILow | null> {
  const { distance } = timed.staging.staging.tolerance;
  const [{ second: from }, { second: to }] = pair;
  const looks: ILook[] = [];
  const lows: ILook[] = [];
  const lookAt = (second: number): IAutoMovieStagingResult<ILook> => {
    const read: IAutoMovieStagingResult<readonly [number, number][]> = heightsAt(lifted, second);
    if (!read.success) return read;
    const [[one, oneRate], [other, otherRate]] = read.value as [[number, number], [number, number]];
    const [first, last]: readonly [number, number] = [one - pair[0].level, other - pair[1].level];
    return {
      success: true,
      value: first >= last ? { second, by: 0, over: first, rate: oneRate } : { second, by: 1, over: last, rate: otherRate },
    };
  };
  const keep = (look: ILook): void => {
    if (look.over < -distance) lows.push(look);
  };
  // A base can rise and fall several times without a solved pose. A cubic
  // across one of its knots need not see any of those changes of direction.
  const frames = pair.flatMap(({ frames }) => frames.slice(0, 2));
  const bodies = new Set(frames.flatMap((frame) => bodiesRead(timed.staging, frame)));
  const cuts = new Set([from, to, ...solved.filter((one) => from < one && one < to)]);
  const byBody = new Map<number, IAutoMovieResolvedPieces[]>();
  for (const part of lifted) {
    if (part.interval.end <= from || part.interval.start >= to) continue;
    const own = byBody.get(part.body);
    if (own) own.push(part);
    else byBody.set(part.body, [part]);
  }
  // A carried root follows its holder, including all of that link's keys.
  for (const body of bodies)
    for (const part of byBody.get(body) ?? []) {
      if (part.holder >= 0) {
        const holder = holderLink(timed.staging, body, part.holder);
        if (holder !== null && holder.body >= 0) bodies.add(holder.body);
      }
      const start = Math.max(from, part.interval.start);
      const end = Math.min(to, part.interval.end);
      cuts.add(start);
      cuts.add(end);
      const links = part.parted?.flatMap((one) => [one.place, one.attitude]) ?? [];
      for (const curve of [part.place, part.attitude, ...part.coordinates, ...links]) {
        if (curve === null) continue;
        let at = start;
        for (;;) {
          const next = nextCurveKnot(curve, at);
          if (!(at < next && next < end)) break;
          cuts.add(next);
          at = next;
        }
      }
    }
  for (const second of [...cuts].sort((a, b) => a - b)) {
    const look: IAutoMovieStagingResult<ILook> = lookAt(second);
    if (!look.success) return look;
    looks.push(look.value);
    if (from < second && second < to) keep(look.value);
  }
  const isFound: boolean = lows.length > 0;
  const piece: Float64Array = new Float64Array(4);
  for (let index: number = 1; !isFound && index < looks.length; ++index) {
    const [one, other]: readonly [ILook, ILook] = [looks[index - 1]!, looks[index]!];
    const lasts: number = other.second - one.second;
    Cubic.writeCubicPiece(piece, 0, lasts, one.over, one.rate, other.over, other.rate);
    const lowest: number = Cubic.cubicTurns(piece, 0, 0, lasts)
      .filter((after) => Cubic.cubicAcceleration(piece, 0, after) > 0)[0] ?? lasts / 2;
    const second = one.second + lowest;
    if (!(one.second < second && second < other.second)) continue;
    const look: IAutoMovieStagingResult<ILook> = lookAt(second);
    if (!look.success) return look;
    keep(look.value);
  }
  if (lows.length === 0) return { success: true, value: null };
  const { second, by, over }: ILook = lows.reduce((least, one) => (one.over < least.over ? one : least));
  const plain: IAutoMovieStagingResult<readonly [number, number][]> = heightsAt(below, second);
  if (!plain.success) return plain;
  return {
    success: true,
    value: {
      missing: -over,
      lift: { ...pair[by], interval: { start: from, end: to }, second, height: pair[by].level - plain.value[by]![0], lasts: false },
    },
  };

  /** For each lift the height of its second frame over the first, with its change per second. */
  function heightsAt(
    pieces: readonly IAutoMovieResolvedPieces[],
    second: number,
  ): IAutoMovieStagingResult<readonly [number, number][]> {
    const read: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(
      timed, pieces, frames, second, "left",
    );
    if (!read.success) return read;
    return {
      success: true,
      value: pair.map((_, index): [number, number] => {
        const { values, rates } = relativeMotion(read.value[2 * index]!, read.value[2 * index + 1]!).place;
        return [values[1]!, rates[1]!];
      }),
    };
  }
}

/** Where a lifted frame is still under the height of both of its contacts. */
interface ILow {
  /** Metres that the lifted movement lacks there. */
  readonly missing: number;

  /** What gives it the height of the nearer contact there. */
  readonly lift: IEdgeLift;
}

interface ILook {
  readonly second: number;

  /** Which of both lifts asks for less there. */
  readonly by: 0 | 1;

  /** Metres above what that one asks for, below zero where they are missing. */
  readonly over: number;
  readonly rate: number;
}
