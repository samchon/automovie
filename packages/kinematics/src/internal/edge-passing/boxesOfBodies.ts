import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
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

/** A box over some seconds: least and greatest x, y, z. */
interface IBoxed extends IAutoMovieMotionInterval {
  readonly box: readonly number[];
}

/** What is nowhere, and what can be anywhere. */
const NOWHERE: readonly number[] = [
  Infinity,
  Infinity,
  Infinity,
  -Infinity,
  -Infinity,
  -Infinity,
];
const ANYWHERE: readonly number[] = [
  -Infinity,
  -Infinity,
  -Infinity,
  Infinity,
  Infinity,
  Infinity,
];

/**
 * Tell in which boxes of the world a body with all its solids stays over the staging.
 *
 * Each piece of the curve of its root gives one box, wider by the reach of its joints. A held body
 * is within the box of its holder, wider by the place at which it is held. Such a box is a bound,
 * so it is too large rather than too small. A body is nowhere before and after it exists.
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
      .flatMap(({ interval, holder, place }): readonly IBoxed[] => {
        if (place === null) return [{ ...interval, box: ANYWHERE }];
        const own: readonly IBoxed[] = boxesOfCurve(place, interval);
        if (holder === -1)
          return own.map((one) => ({ ...one, box: widen(one.box, reach) }));
        const link: ReturnType<typeof holderLink> = holderLink(staging, body, holder);
        if (link === null) return [{ ...interval, box: ANYWHERE }];
        if (link.body === -1)
          return own.map((one) => ({ ...one, box: widen(one.box, reach) }));
        const far = (box: readonly number[], axis: number): number => Math.max(-box[axis]!, box[3 + axis]!);
        let arm = 0;
        for (const { box } of own)
          arm = Math.max(arm, AutoMovieGeometryMath.hypot(far(box, 0), far(box, 1), far(box, 2)));
        return boxesOf(link.body)
          .filter(({ start, end }) => start <= interval.end && interval.start <= end)
          .map(({ start, end, box }) => ({
            start: Math.max(start, interval.start), end: Math.min(end, interval.end), box: widen(box, arm + reach),
          }));
      })
      .filter(({ start, end }) => start < end);
    known.set(body, found);
    return found;
  };
  return (body) => {
    const times: number[] = [whole.start];
    const boxes: number[] = [];
    const lay = (until: number, box: readonly number[]): void => {
      if (until <= times.at(-1)!) return;
      times.push(until);
      boxes.push(...box);
    };
    for (const { start, end, box } of boxesOf(body)) {
      lay(start, NOWHERE);
      lay(end, box);
    }
    lay(whole.end, NOWHERE);
    // A staging without a length has no box, and then nothing bounds a place.
    if (boxes.length === 0) lay(whole.start + 1, ANYWHERE);
    return { times: Float64Array.from(times), boxes: Float64Array.from(boxes) };
  };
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
      const { least, greatest } = AutoMovieGeometryCubicPieceOperations.cubicRange(coefficients, 4 * (3 * piece + axis), 0, to - from);
      [box[axis], box[3 + axis]] = [least, greatest];
    }
    // Outside of its knots a curve keeps the value of its end.
    return { start: piece === 0 ? start : Math.max(from, start), end: piece === last ? end : Math.min(to, end), box };
  }).filter((one) => one.start < one.end);
}

function widen(box: readonly number[], by: number): readonly number[] {
  return box.map((value, at) => (at < 3 ? value - by : value + by));
}
