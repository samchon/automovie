import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedBody,
  IAutoMovieResolvedPartedPieces,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { AutoMovieKinematicsHolderReading } from "../../services/AutoMovieKinematicsHolderReading";
import { cutCurve } from "../curve-writing/cutCurve";
import type { ReportFinding } from "./ReportFinding";
import { curveValue } from "./curveValue";
import { holdValue } from "./holdValue";
import { overlaps } from "./overlaps";
import { startRoot } from "./startRoot";

/**
 * Let the entries of one body follow each other over the time in which it exists, and tell
 * what they lack for it.
 *
 * In a gap the body stays as it was left, and before its first movement as that begins. Of
 * two movements at one time the one that begins first counts. A body that nothing moves
 * stands at its declared start. A root that is stated in another frame than its phase asks
 * for is played in the frame in which it is stated.
 *
 * The seconds are compared to the last bit, because both sides come from one schedule.
 *
 * @param last Second at which the motion ends.
 * @param entries The entries of the body, by their begin.
 * @param held Who holds this body in each of its phases, in order of time.
 * @returns The entries without a gap and without an overlap, each with a whole root and all
 *   coordinates. Sound ones are given back as they came.
 */
export function coverBody(
  staging: IAutoMovieResolvedStaging,
  schedule: IAutoMovieResolvedSchedule,
  last: number,
  number: number,
  exists: IAutoMovieMotionInterval | null,
  entries: readonly IAutoMovieResolvedPieces[],
  held: readonly AutoMovieKinematicsHolderReading.IHeld[],
  report: ReportFinding,
): readonly IAutoMovieResolvedPieces[] {
  const { id, rig, start: begin }: IAutoMovieResolvedBody = staging.bodies[number]!;
  const width: number = rig.coordinates.length;
  const segments: readonly (string | number)[] = ["bodies", number];
  const missing = (start: number, end: number, what: string): void => report({
    kind: "missing",
    segments,
    value: [start, end],
    expected: `Curves of ${what} of ${id} from ${start} to ${end} s`,
    reason: `Nothing states ${what} of ${id} from ${start} to ${end} s, so it stays where it was last.`,
    fix: "Lay its movement over all the time in which it exists.",
  });
  const twice = (start: number, end: number, what: string): void => report({
    kind: "conflict",
    segments,
    value: [start, end],
    expected: `One movement of ${id} at each second in which it exists`,
    reason: `${what} of ${id} from ${start} to ${end} s, and it is left out there.`,
    fix: "End one movement where the next one begins.",
  });
  if (!exists) {
    for (const { interval } of entries)
      twice(interval.start, interval.end, "A movement is stated outside the existence");
    return [];
  }

  const { position, rotation } = startRoot(staging, number);
  const rest: IAutoMovieResolvedPieces = {
    body: number,
    interval: exists,
    holder: -1,
    coordinates: rig.coordinates.map(() => null),
    place: holdValue("place", [position.x, position.y, position.z], exists),
    attitude: holdValue(
      "attitude",
      [rotation.x, rotation.y, rotation.z, rotation.w],
      exists,
    ),
    still: begin?.values ?? Float64Array.from(rig.coordinates, (one) => one.rest),
  };
  const covered: IAutoMovieResolvedPieces[] = [];
  /** Seconds at which an entry meets one that was mended, so that no curve of it may go on. */
  const mended: Set<number> = new Set();
  /** How far the answer reaches. */
  let done: number = exists.start;
  /** How far the entries reach, also behind the existence. */
  let reached: number = exists.start;
  /** Let the body stay as an entry has it at a second. */
  const stay = (
    entry: IAutoMovieResolvedPieces,
    second: number,
    side: AutoMovieCompilerSide,
    until: number,
  ): void => {
    const interval: IAutoMovieMotionInterval = { start: done, end: until };
    mended.add(done).add(until);
    const hold = (curve: IAutoMovieStagedCurve): IAutoMovieStagedCurve =>
      holdValue(curve.kind, curveValue(curve, second, side), interval);
    const off: readonly IAutoMovieResolvedPartedPieces[] = (
      entry.parted ?? []
    ).filter(({ place }) => place.times[0]! <= second);
    covered.push({
      body: number,
      interval,
      holder: entry.holder,
      coordinates: entry.coordinates.map(() => null),
      place: hold(entry.place!),
      attitude: hold(entry.attitude!),
      ...(off.length > 0 && {
        parted: off.map(({ link, place, attitude }) => ({
          link,
          place: hold(place),
          attitude: hold(attitude),
        })),
      }),
      still: entry.still.map((value, index) => (entry.coordinates[index]
        ? curveValue(entry.coordinates[index]!, second, side)[0]!
        : value)),
    });
    done = until;
  };

  /** The first phase that a later entry can still meet. */
  let ahead: number = 0;
  /** Find the first phase of an entry that another one holds. No entry begins before the one that was asked last. */
  const otherHolder = (
    holder: number,
    interval: IAutoMovieMotionInterval,
  ): AutoMovieKinematicsHolderReading.IHeld | undefined => {
    const spanAt = (index: number): IAutoMovieMotionInterval => {
      const { start, end } = schedule.phases[held[index]!.phase]!.interval;
      return { start, end: Math.min(end, last) };
    };
    while (ahead < held.length && spanAt(ahead).end < interval.start) ++ahead;
    for (let index: number = ahead; index < held.length; ++index) {
      const span: IAutoMovieMotionInterval = spanAt(index);
      if (span.start > interval.end) return undefined;
      if (held[index]!.holder !== holder && overlaps(span, interval)) return held[index];
    }
    return undefined;
  };

  entries.forEach((entry, index) => {
    const { interval, holder, place, attitude, coordinates, still } = entry;
    if (interval.start > reached)
      missing(reached, interval.start, "the movement");
    else if (interval.start !== reached)
      twice(interval.start, Math.min(reached, interval.end), index ? "Two movements are stated" : "A movement is stated before the existence");
    if (!place) missing(interval.start, interval.end, "the place of the root");
    if (!attitude)
      missing(interval.start, interval.end, "the attitude of the root");
    const counts: boolean = coordinates.length === width && still.length === width;
    if (!counts)
      missing(interval.start, interval.end, `each of the ${width} coordinates`);
    const other = otherHolder(holder, interval);
    if (other) {
      const name = (relation: number): string => (relation < 0 ? "the world" : `the relation ${staging.statements[relation]?.address.path.join("/") ?? relation}`);
      report({
        kind: "conflict", segments, value: [holder, other.holder], expected: `A root in the frame of ${name(other.holder)}`,
        reason: `The root of ${id} is stated in the frame of ${name(holder)} at ${interval.start} s, where ${name(other.holder)} places it.`,
        fix: "State the root in the frame of the holder of its phase.",
      });
    }
    if (interval.end > reached) reached = interval.end;

    const before: IAutoMovieResolvedPieces = covered.at(-1) ?? rest;
    const kept = (kind: "place" | "attitude"): IAutoMovieStagedCurve => holdValue(kind, curveValue(before[kind]!, done, "left"), interval);
    const whole: IAutoMovieResolvedPieces = place && attitude && counts ? entry : {
      ...entry, place: place ?? kept("place"), attitude: attitude ?? kept("attitude"),
      coordinates: rig.coordinates.map((_, own) => coordinates[own] ?? null), still: Float64Array.from(rig.coordinates, (
        one,
        own,
      ) => still[own] ?? one.rest),
    };
    const lasts: boolean = interval.start < interval.end || (exists.start === exists.end && !covered.length);
    if (interval.start === done && interval.end <= exists.end && lasts) {
      if (whole !== entry) mended.add(interval.start).add(interval.end);
      covered.push(whole);
      done = interval.end;
      return;
    }
    const during: IAutoMovieMotionInterval = { start: Math.max(done, interval.start), end: Math.min(interval.end, exists.end) };
    if ((during.start < during.end) === false) return;
    if (during.start > done)
      stay(covered.at(-1) ?? whole, covered.length ? done : during.start, covered.length ? "left" : "right", during.start);
    mended.add(during.start).add(during.end);
    covered.push({ ...whole, interval: during });
    done = during.end;
  });
  if (!entries.length || exists.end > reached)
    missing(reached, exists.end, "the movement");
  else if (exists.end !== reached)
    twice(exists.end, reached, "A movement is stated behind the existence");
  if (!covered.length || done < exists.end)
    stay(covered.at(-1) ?? rest, done, "left", exists.end);
  return covered.map((entry) => {
    const [start, end] = [
      mended.has(entry.interval.start) ? entry.interval.start : -Infinity,
      mended.has(entry.interval.end) ? entry.interval.end : Infinity,
    ];
    if (start === -Infinity && end === Infinity) return entry;
    const cut = (curve: IAutoMovieStagedCurve): IAutoMovieStagedCurve =>
      cutCurve(curve, start, end);
    return {
      ...entry,
      place: entry.place && cut(entry.place),
      attitude: entry.attitude && cut(entry.attitude),
      coordinates: entry.coordinates.map((curve) => curve && cut(curve)),
      ...(entry.parted && {
        parted: entry.parted
          .filter(({ place }) => place.times[0]! < end)
          .map(({ link, place, attitude }) => ({
            link,
            place: cut(place),
            attitude: cut(attitude),
          })),
      }),
    };
  });
}
