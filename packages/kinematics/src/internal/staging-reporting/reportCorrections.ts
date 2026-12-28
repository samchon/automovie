import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedReads,
  IAutoMovieStagedMotion,
  IAutoMovieStagingHeld,
  IAutoMovieStagingOpponent,
  IAutoMovieStagingReportCorrection,
} from "@automovie/interface";

import { coordinateTolerance } from "../least-work/coordinateTolerance";
import type { IReportBasis } from "./IReportBasis";
import { addOpponents } from "./addOpponents";
import { clipTimes } from "./clipTimes";
import { compareCoordinate } from "./compareCoordinate";
import { compareRoot } from "./compareRoot";
import { isSameCurve } from "./isSameCurve";
import { rigCoordinate } from "./rigCoordinate";

/**
 * Tell where the played motion left the one that was laid before its corrections, by how much
 * and for what.
 *
 * What a correction was made for is known where a solve told what stood against a statement
 * within that time. One that served its statement entirely tells nothing, so its list can be
 * empty.
 *
 * @param reads What each statement reads.
 * @param only Bodies with a base whose growth time the report has to explain.
 */
export function reportCorrections(
  { context, held }: IReportBasis,
  reads: IAutoMovieResolvedReads,
  only?: ReadonlySet<number>,
): readonly IAutoMovieStagingReportCorrection[] {
  const { laid, motion, staging } = context;
  if (laid === null) return [];
  const { tolerance } = staging.staging;
  const heldByBody: Map<number, IAutoMovieStagingHeld[]> | null = !only && held.length > 0
    ? new Map()
    : null;
  if (heldByBody !== null) {
    for (const one of held) {
      const seen: Set<number> = new Set();
      for (const { body } of reads.statements[one.statement]!.unknowns) {
        if (seen.has(body)) continue;
        seen.add(body);
        const list = heldByBody.get(body);
        if (list) list.push(one);
        else heldByBody.set(body, [one]);
      }
    }
  }
  return motion.bodies.flatMap((body, number) => {
    if (only && !only.has(number)) return [];
    const { rig } = body;
    const times: readonly IAutoMovieMotionInterval[] = clipTimes(body.exists, motion.interval).flatMap((
      one,
    ) => clipTimes(laid.bodies[number]!.exists, one));
    const coordinates: readonly IAutoMovieStagingReportCorrection[] = rig.coordinates.flatMap((
      { unit },
      coordinate,
    ) => {
      if (isSameNumber(motion, laid, number, coordinate)) return [];
      const near: number = coordinateTolerance(rig, coordinate, tolerance);
      return times
        .flatMap((interval) => compareCoordinate(motion, laid, number, coordinate, near, interval))
        .map(({ interval, most, worst, local }): IAutoMovieStagingReportCorrection => ({
          ...(local ? { local } : {}),
          body: body.id, coordinate: rigCoordinate(rig, coordinate), interval,
          most: worst === null && local?.extreme === undefined ? null : { value: most, unit },
          turn: null, worst, for: causes(number, interval),
        }));
    });
    const roots: readonly IAutoMovieStagingReportCorrection[] = times
      .flatMap((interval) => compareRoot(context, laid, number, interval))
      .map((
        { interval, most, turn, worst },
      ): IAutoMovieStagingReportCorrection => ({
        body: body.id, coordinate: null, interval, most: { value: most, unit: "m" }, turn, worst, for: causes(number, interval),
      }));
    return [...roots, ...coordinates];
  });

  function causes(
    number: number,
    { start, end }: IAutoMovieMotionInterval,
  ): readonly IAutoMovieStagingOpponent[] {
    if (heldByBody === null) return [];
    const own: readonly IAutoMovieStagingHeld[] | undefined = heldByBody.get(number);
    if (own === undefined) return [];
    let found: readonly IAutoMovieStagingOpponent[] = [];
    for (const { second, against, statement } of own) {
      if (second < start || second > end) continue;
      found = addOpponents(found, [
        { type: "statement", statement: staging.statements[statement]!.address },
        ...against,
      ]);
    }
    return found;
  }
}

/** Whether both motions write a coordinate by the same numbers, which most of them do. */
function isSameNumber(
  played: IAutoMovieStagedMotion,
  laid: IAutoMovieStagedMotion,
  number: number,
  coordinate: number,
): boolean {
  const [a, b] = [played.bodies[number]!, laid.bodies[number]!];
  const [own, before]: readonly [number, number] = [
    a.coordinates[coordinate]!,
    b.coordinates[coordinate]!,
  ];
  return own < 0 || before < 0
    ? own < 0 && before < 0 && a.still[coordinate] === b.still[coordinate]
    : isSameCurve(played.curves[own]!, laid.curves[before]!);
}
