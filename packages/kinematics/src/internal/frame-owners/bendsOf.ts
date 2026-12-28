import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { listCurveKnots } from "../mass-movement/listCurveKnots";
import { groupPieces } from "../piece-joining/groupPieces";
import { borneBodies } from "./borneBodies";

/**
 * Seconds at which one of some bodies bends, or one that bears it. They stand in no order and
 * may repeat.
 *
 * @param pieces The curves of the bodies, each in the axes of what holds it.
 * @param led A body whose root goes where its mass leads it. What is read against that root does not bend where the
 *   place of the root does, so those seconds are left out. The mass is laid over what was read and leads the root in turn,
 *   so each laying would otherwise begin with all knots of the one before and add its own.
 * @param window Restrict repeated knots to the seconds the caller reads. Callers that shift
 *   the bends later can omit it to get the whole movement.
 */
export function bendsOf(
  staging: IAutoMovieResolvedStaging,
  pieces: readonly IAutoMovieResolvedPieces[] | ReturnType<typeof groupPieces>,
  named: Iterable<number>,
  led: number | null = null,
  window?: IAutoMovieMotionInterval,
): readonly number[] {
  const groups = pieces instanceof Map ? pieces : groupPieces(pieces);
  const bodies: ReadonlySet<number> = borneBodies(staging, groups, named);
  const bends: number[] = [];
  for (const body of bodies)
    for (const { interval, place, attitude, coordinates, parted } of groups.get(body) ?? []) {
      const from: number = Math.max(
        interval.start,
        window?.start ?? interval.start,
      );
      const to: number = Math.min(interval.end, window?.end ?? interval.end);
      if (to < from) continue;
      if (from === interval.start) bends.push(from);
      if (to === interval.end) bends.push(to);
      const add = (curve: IAutoMovieStagedCurve | null): void => {
        if (curve === null) return;
        for (const second of listCurveKnots(curve, from, to)) bends.push(second);
      };
      if (body !== led) add(place);
      add(attitude);
      for (const curve of coordinates) add(curve);
      for (const one of parted ?? []) {
        add(one.place);
        add(one.attitude);
      }
    }
  return bends;
}
