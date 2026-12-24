import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedMass,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieVector3,
} from "@automovie/interface";

import { frameBodies } from "../solve-order/frameBodies";
import type { ILoadPart } from "./ILoadPart";
import { readMassNumbers } from "./readMassNumbers";

/** Part of a second by which rounding may part the end of a record from the begin of the next. */
const ROUNDING: number = 1 / 1073741824;

/** Places in a record at which the distance of a load from the centre is taken. */
const SHARES: readonly number[] = [0, 0.25, 0.5, 0.75, 1];

/**
 * List what a relation bears over its whole time, or `null` when the common masses do not
 * tell it.
 *
 * A record names the loads on the bodies that move together. Those of the second frame are
 * asked first, then those of the first one, on which the load acts the other way round. A
 * record of one side that does not name the relation says that it bears nothing. A record of
 * both sides leaves open what passes between them.
 *
 * A force that is wrong by `2 m d / T^2` for a whole phase of the length `T` moves the mass
 * `m` by the tolerance `d`. The moment may err by this force at the greatest distance of the
 * load from the centre, which itself is known within `d`.
 *
 * @param number Number of the statement.
 * @param interval Seconds in which the relation holds.
 * @param snap Brings a second to that of an event which differs by rounding alone.
 */
export function listLoadParts(
  staging: IAutoMovieResolvedStaging,
  schedule: IAutoMovieResolvedSchedule,
  masses: readonly IAutoMovieResolvedMass[],
  number: number,
  interval: IAutoMovieMotionInterval,
  snap: (second: number, near: number) => number,
): readonly ILoadPart[] | null {
  const { distance } = staging.staging.tolerance;
  const [a, b] = staging.statements[number]!.frames.map(
    (frame): ReadonlySet<number> => new Set(frameBodies(frame)),
  );
  const near: number = ROUNDING * Math.max(1, Math.abs(interval.end));
  const loadOf = (
    mass: IAutoMovieResolvedMass,
  ): IAutoMovieResolvedMass.ILoad | null => mass.loads.find((
    { relation },
  ) => relation === number) ??
    null;

  const cover = (
    own: ReadonlySet<number>,
    other: ReadonlySet<number>,
  ): readonly (readonly [IAutoMovieResolvedMass, IAutoMovieMotionInterval])[] | null => {
    const records: readonly IAutoMovieResolvedMass[] = masses
      .filter((mass) => mass.bodies.some((body) => own.has(body)) && (loadOf(mass) !== null || !mass.bodies.some((
        body,
      ) => other.has(body))))
      .sort((one, two) => one.interval.start - two.interval.start);
    if (interval.start === interval.end) {
      const here = records.find(
        ({ interval: { start, end } }) => start <= interval.start && end >= interval.start,
      );
      return here ? [[here, interval]] : null;
    }
    const covered: (readonly [IAutoMovieResolvedMass, IAutoMovieMotionInterval])[] = [];
    let reached: number = interval.start;
    for (const mass of records) {
      const { start, end } = mass.interval;
      if (end <= reached + near) continue;
      if (start > reached + near) return null;
      const next: number = end >= interval.end - near
        ? interval.end
        : snap(end, near);
      covered.push([mass, { start: reached, end: next }]);
      reached = next;
      if (reached === interval.end) return covered;
    }
    return null;
  };
  const onSecond = cover(b!, a!);
  const parts = onSecond ?? cover(a!, b!);
  if (!parts) return null;

  const arms: Map<number, number> = new Map();
  for (const [mass] of parts) {
    const load = loadOf(mass);
    if (!load) continue;
    const { interval: { start, end }, phase, rate } = mass;
    const far: readonly number[] = SHARES.map((share) => {
      const at: number = share * (end - start);
      return AutoMovieGeometryVector3.distance(
        readMassNumbers(load.point, rate, at).value,
        readMassNumbers(mass.centre, rate, at).value,
      );
    });
    arms.set(phase, Math.max(arms.get(phase) ?? 0, ...far));
  }
  const touch = (
    [mass, { start, end }]: (typeof parts)[number],
    side: "begin" | "end",
  ): IAutoMovieVector3 | null => {
    const load = loadOf(mass);
    return load &&
      readMassNumbers(load.point, mass.rate, (side === "begin" ? start : end) - mass.interval.start).value;
  };
  const first: IAutoMovieVector3 | null = parts.reduce<IAutoMovieVector3 | null>(
    (found, part) => found ?? touch(part, "begin"),
    null,
  );
  let rest: IAutoMovieVector3 | null = first;
  return parts.map((part): ILoadPart => {
    const [mass, during] = part;
    const { start, end } = schedule.phases[mass.phase]!.interval;
    const force: number = (2 * mass.mass * distance) / (end - start) ** 2;
    rest = touch(part, "end") ?? rest;
    return {
      interval: during,
      mass,
      load: loadOf(mass),
      sign: onSecond ? 1 : -1,
      rest,
      distance,
      force,
      moment: force * ((arms.get(mass.phase) ?? 0) + distance),
    };
  });
}
