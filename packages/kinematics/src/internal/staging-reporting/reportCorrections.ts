import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedReads,
  IAutoMovieStagedBody,
  IAutoMovieStagedCurve,
  IAutoMovieStagedMotion,
  IAutoMovieStagingHeld,
  IAutoMovieStagingOpponent,
  IAutoMovieStagingReportCorrection,
  IAutoMovieTolerance,
} from "@automovie/interface";

import type { ICubicExcursion } from "../least-work/ICubicExcursion";
import { coordinateTolerance } from "../least-work/coordinateTolerance";
import type { ICorrectionFacts } from "./ICorrectionFacts";
import type { IDifference } from "./IDifference";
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
 * @param only When only growth is asked, the base intervals that need a witness for each body.
 * @param reuse Optional prior raw cell/root facts and callback to receive this run's facts.
 */
export function reportCorrections(
  { context, held }: IReportBasis,
  reads: IAutoMovieResolvedReads,
  only?: ReadonlyMap<number, readonly IAutoMovieMotionInterval[]>,
  reuse?: {
    readonly from?: ICorrectionFacts;
    readonly into?: (facts: ICorrectionFacts) => void;
  },
): readonly IAutoMovieStagingReportCorrection[] {
  const { laid, motion, staging, work } = context;
  if (laid === null) return [];
  const { tolerance } = staging.staging;
  const nextCells: Map<string, readonly ICubicExcursion[]> | undefined =
    reuse?.into === undefined ? undefined : new Map();
  const nextRoots:
    | Map<string, readonly (IDifference & { readonly turn: number })[]>
    | undefined = reuse?.into === undefined ? undefined : new Map();
  const coordReuse =
    reuse === undefined
      ? undefined
      : {
          ...(reuse.from === undefined ? {} : { from: reuse.from.cells }),
          ...(nextCells === undefined ? {} : { into: nextCells }),
        };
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
  const result: readonly IAutoMovieStagingReportCorrection[] = motion.bodies.flatMap((body, number) => {
    if (only && !only.has(number)) return [];
    const { rig } = body;
    const times: readonly IAutoMovieMotionInterval[] = clipTimes(body.exists, motion.interval).flatMap((
      one,
    ) => clipTimes(laid.bodies[number]!.exists, one));
    let pending = only?.get(number);
    const needed = ({ start, end }: IAutoMovieMotionInterval): boolean =>
      !pending || pending.some((base) => start < base.end && end > base.start);
    if (pending && !times.some(needed)) return [];
    const coordinates: IAutoMovieStagingReportCorrection[] = [];
    work?.debit("dependencies", rig.coordinates.length + times.length);
    for (const [coordinate, { unit }] of rig.coordinates.entries()) {
      if (isSameNumber(motion, laid, number, coordinate)) continue;
      const near: number = coordinateTolerance(rig, coordinate, tolerance);
      for (const time of times) {
        if (!needed(time)) continue;
        const changes = compareCoordinate(motion, laid, number, coordinate, near, time, coordReuse, pending, work);
        for (const { interval, most, worst, local } of changes) {
          coordinates.push({
            ...(local ? { local } : {}),
            body: body.id, coordinate: rigCoordinate(rig, coordinate), interval,
            most: worst === null && local?.extreme === undefined ? null : { value: most, unit },
            turn: null, worst, for: causes(number, interval),
          });
          // Each base needs its own overlapping correction, even on the same body.
          if (pending) {
            pending = pending.filter((base) => interval.start >= base.end || interval.end <= base.start);
            if (pending.length === 0) return coordinates;
          }
        }
      }
    }
    const roots: IAutoMovieStagingReportCorrection[] = [];
    for (const time of times) {
      if (!needed(time)) continue;
      const key = reuse === undefined ? null : freeRootKey(motion, laid, number, time, tolerance);
      const cached = key === null ? undefined : reuse?.from?.roots.get(key);
      const found = cached ?? compareRoot(context, laid, number, time);
      // Retain all differences of the compared span. Only the growth
      // decision can stop at a witness, never a reusable cache entry.
      if (key !== null) nextRoots?.set(key, found);
      for (const { interval, most, turn, worst } of found) {
        if (!needed(interval)) continue;
        roots.push({
          body: body.id, coordinate: null, interval, most: { value: most, unit: "m" }, turn, worst, for: causes(number, interval),
        });
        if (pending) {
          pending = pending.filter((base) => interval.start >= base.end || interval.end <= base.start);
          if (!pending.length) return [...roots, ...coordinates];
        }
      }
    }
    return [...roots, ...coordinates];
  });
  if (reuse?.into !== undefined && nextCells !== undefined && nextRoots !== undefined)
    reuse.into({ cells: nextCells, roots: nextRoots });
  return result;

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

/**
 * Key a root comparison only when both motions place the root freely without repeating curves.
 * Held roots depend on their carrier chain, so they are never assumed independent from local data.
 */
function freeRootKey(
  played: IAutoMovieStagedMotion,
  laid: IAutoMovieStagedMotion,
  number: number,
  interval: IAutoMovieMotionInterval,
  tolerance: IAutoMovieTolerance,
): string | null {
  const a: string | null = freePlacementsKey(played, played.bodies[number]!);
  if (a === null) return null;
  const b: string | null = freePlacementsKey(laid, laid.bodies[number]!);
  if (b === null) return null;
  return `${interval.start}|${interval.end}|${tolerance.distance}|${tolerance.angle}|${tolerance.time}|${a}|${b}`;
}

function freePlacementsKey(
  motion: IAutoMovieStagedMotion,
  body: IAutoMovieStagedBody,
): string | null {
  const parts: string[] = [];
  for (const one of body.placements) {
    if (one.type !== "free") return null;
    const place: string | null = curveKey(motion.curves[one.place]!);
    if (place === null) return null;
    const attitude: string | null = curveKey(motion.curves[one.attitude]!);
    if (attitude === null) return null;
    parts.push(`${one.interval.start}:${one.interval.end}:${place}:${attitude}`);
  }
  return parts.join(";");
}

function curveKey(curve: IAutoMovieStagedCurve): string | null {
  if (curve.repeats) return null;
  return `${curve.kind}:${curve.width}:${curve.times.join(",")}:${curve.coefficients.join(",")}:${curve.terminal?.join(",") ?? ""}`;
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
