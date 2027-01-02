import { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { overwriteCurve } from "../curve-writing/overwriteCurve";
import { standCurve } from "../curve-writing/standCurve";
import { coordinateTolerance } from "../least-work/coordinateTolerance";
import { followLed } from "../least-work/followLed";
import { followRange } from "../least-work/followRange";
import { prepareTablePieces } from "../least-work/prepareTablePieces";
import { readKnot } from "../least-work/readKnot";
import { statedStart } from "../least-work/statedStart";
import type { IMadeMovement } from "../leg-solving/IMadeMovement";
import type { ITimed } from "../leg-solving/ITimed";
import type { ILedCoordinate } from "../rig-asking/ILedCoordinate";
import { listLedCoordinates } from "../rig-asking/listLedCoordinates";
import { jointRows } from "./jointRows";
import { keepOpened } from "./keepOpened";
import { keepRange } from "./keepRange";
import { keepSums } from "./keepSums";
import { prescribedAt } from "./prescribedAt";
import { stopSlack } from "./stopSlack";

/**
 * Lay what a coupling leads along its leaders, wherever these have been led by a target or a correction.
 *
 * A solve gives leader and follower values that agree, but each of them goes to its value on a way of
 * its own, and a bent law does not hold between two such ways. So a follower is no freedom of the
 * movement: its value is read from its leaders, as a body with joints in reduced coordinates has it.
 *
 * A follower that a statement names keeps its way, and so does one that begins beside its law. What is
 * missed there is left to the solve.
 *
 * A range that another joint opens is no fixed stop either. Between two poses that lie within it a joint could pass
 * it, so it is held at its stop along the way of the other one.
 *
 * @param pieces One entry for each body over its whole time, as its joints are played.
 * @param tellStopped Receives the curves of a body before they were held at such a stop.
 * @param previous What an earlier call with the same instants told to `tellLed`.
 * @param instants Seconds at which a follower has the value and the rate of its law itself.
 */
export function keepLed(
  timed: Pick<ITimed, "staging" | "reads" | "schedule" | "jointIndex"> & Partial<Pick<ITimed, "begin">>,
  pieces: readonly IAutoMovieResolvedPieces[],
  tellStopped: (
    body: number,
    curves: ReadonlyMap<number, IAutoMovieStagedCurve>,
  ) => void,
  previous?: ReadonlyMap<number, readonly IMadeMovement.ILedJoints[]>,
  tellLed?: (body: number, records: readonly IMadeMovement.ILedJoints[]) => void,
  instants: readonly number[] = [],
  resumed?: readonly IAutoMovieResolvedPieces[],
): readonly IAutoMovieResolvedPieces[] {
  const { staging } = timed;
  const { tolerance } = staging.staging;
  let uses: ReturnType<ReturnType<typeof jointRows>["uses"]> | undefined;
  interface IBodyPlan {
    readonly laws: ReadonlyMap<number, ILedCoordinate>;
    readonly opened: readonly number[];
    readonly sums: boolean;
    readonly ranges: boolean;
    readonly driven: ReadonlySet<number> | undefined;
    readonly active: boolean;
  }
  const bodyPlans: Map<number, IBodyPlan> = new Map();
  const priorCursors: Map<number, number> = new Map();
  const findPrior = (
    body: number,
    start: number,
    end: number,
  ): IMadeMovement.ILedJoints | undefined => {
    const list = previous?.get(body);
    if (list === undefined || list.length === 0) return undefined;
    const binarySearch = (highBound: number): IMadeMovement.ILedJoints | undefined => {
      let low = 0;
      let high = highBound;
      while (low < high) {
        const mid = (low + high) >>> 1;
        const probe = list[mid]!;
        if (
          probe.interval.start < start ||
          (Object.is(probe.interval.start, start) && probe.interval.end < end)
        )
          low = mid + 1;
        else high = mid;
      }
      const hit = low < highBound ? list[low] : undefined;
      return hit !== undefined &&
        Object.is(hit.interval.start, start) &&
        Object.is(hit.interval.end, end)
        ? hit
        : undefined;
    };
    let cursor = priorCursors.get(body) ?? 0;
    if (cursor >= list.length) {
      const tail = list[list.length - 1]!;
      return start > tail.interval.start ||
        (Object.is(start, tail.interval.start) && end > tail.interval.end)
        ? undefined
        : binarySearch(list.length);
    }
    let entry = list[cursor]!;
    if (
      start < entry.interval.start ||
      (Object.is(start, entry.interval.start) && end < entry.interval.end)
    )
      return binarySearch(cursor);
    for (;;) {
      if (
        Object.is(entry.interval.start, start) &&
        Object.is(entry.interval.end, end)
      ) {
        priorCursors.set(body, cursor + 1);
        return entry;
      }
      if (
        entry.interval.start > start ||
        (Object.is(entry.interval.start, start) && entry.interval.end > end)
      ) {
        priorCursors.set(body, cursor);
        return undefined;
      }
      ++cursor;
      if (cursor >= list.length) {
        priorCursors.set(body, cursor);
        return undefined;
      }
      entry = list[cursor]!;
    }
  };
  const recorded: Map<number, IMadeMovement.ILedJoints[]> | undefined =
    tellLed === undefined ? undefined : new Map();
  const result = pieces.map((one): IAutoMovieResolvedPieces => {
    const { body, interval } = one;
    const { rig } = staging.bodies[body]!;
    let plan = bodyPlans.get(body);
    if (plan === undefined) {
      const laws: Map<number, ILedCoordinate> = new Map();
      for (const law of listLedCoordinates(rig))
        if (!laws.has(law.follower)) laws.set(law.follower, law);
      const opened: readonly number[] = [...rig.coordinates.keys()].filter((
        coordinate,
      ) => rig.coordinates[coordinate]!.by !== null);
      const sums = rig.couplings.some((law) => law.type === "sum" && law.least === law.most);
      const ranges = rig.couplings.some((law) => law.type === "sum" && law.least !== law.most);
      if (laws.size === 0 && opened.length === 0 && !sums && !ranges) {
        plan = { laws, opened, sums, ranges, driven: undefined, active: false };
      } else {
        uses ??= jointRows(timed).uses();
        for (const coordinate of uses.named[body] ?? []) laws.delete(coordinate);
        const driven = uses.drivers[body];
        plan = {
          laws,
          opened,
          sums,
          ranges,
          driven,
          active: !(laws.size === 0 && opened.length === 0 && ((!sums && !ranges) || !driven)),
        };
      }
      bodyPlans.set(body, plan);
    }
    if (!plan.active) return one;
    const { laws, opened, sums, ranges, driven } = plan;

    const joints = { coordinates: [...one.coordinates], still: one.still.slice() };
    if (sums && driven) keepSums(staging, one, joints, driven, uses!.named[body]!, laws);
    const rangeUnproved: Map<number, IAutoMovieMotionInterval> = new Map();
    if (ranges && driven) {
      const from: number = Math.max(
        interval.start,
        timed.begin !== undefined && timed.begin > 0
          ? timed.schedule.seconds[timed.begin]!
          : -Infinity,
      );
      if (from < interval.end) {
        const span: IAutoMovieMotionInterval = { start: from, end: interval.end };
        const named: ReadonlySet<number> = uses!.named[body] ?? new Set();
        const taken: Set<number> = new Set();
        const { start: bodyStart } = staging.bodies[body]!;
        for (const law of rig.couplings) {
          if (law.type !== "sum" || law.least === law.most) continue;
          const bound: number = law.least > -Infinity ? law.least : law.most;
          if (Math.abs(bound) === Infinity) continue;
          const edge = { ...law, least: bound, most: bound };
          const followers: readonly number[] = AutoMovieGeometryRigRoomOperations.followersOf(edge).filter(
            (c: number): boolean => !driven.has(c) && !named.has(c) && !laws.has(c) && !taken.has(c),
          );
          if (followers.length !== 1) continue;
          const follower: number = followers[0]!;
          const leaders: readonly number[] = AutoMovieGeometryRigRoomOperations.leadersOf(edge, follower);
          if (!leaders.every((leader: number): boolean => driven.has(leader))) continue;
          const { least, most, by } = rig.coordinates[follower]!;
          if (by !== null) continue;
          let rangeJoints = joints;
          if (from > interval.start && resumed !== undefined) {
            const incoming = resumed.find(
              (entry) => entry.body === body && entry.interval.start < from && from <= entry.interval.end,
            );
            if (incoming !== undefined) {
              const prevCurve = incoming.coordinates[follower]!;
              const prevValue: number = prevCurve === null
                ? incoming.still[follower]!
                : readKnot.scalarValue(prevCurve, from, "left");
              const coords = [...joints.coordinates];
              const stills = joints.still.slice();
              coords[follower] = null;
              stills[follower] = prevValue;
              rangeJoints = { coordinates: coords, still: stills };
            }
          }
          const spans: IAutoMovieMotionInterval[] = [];
          const pushed = followRange(
            rig,
            law,
            (c: number): boolean => c !== follower && driven.has(c),
            rangeJoints,
            span,
            (c: number): number => coordinateTolerance(rig, c, tolerance),
            tolerance.time,
            (_coord: number, s: number, e: number): void => {
              spans.push({ start: s, end: e });
            },
            instants,
          );
          if (!pushed) continue;
          const [, curve] = pushed;
          if (keepRange(curve, least, most, () => false, stopSlack(rig, follower, tolerance)) !== curve) continue;
          if (from === interval.start) {
            const first = readKnot(curve, from, "right");
            if (bodyStart && statedStart(staging, body, follower).rate && first.rate[0] !== bodyStart.rates[follower])
              continue;
            joints.still[follower] = first.value[0]!;
            joints.coordinates[follower] = curve;
          } else {
            joints.coordinates[follower] = overwriteCurve({
              before: joints.coordinates[follower]!,
              kind: "scalar",
              curve,
              values: Float64Array.of(joints.still[follower]!),
              time: span,
              life: interval,
            });
          }
          taken.add(follower);
          for (const unprovedSpan of spans) rangeUnproved.set(follower, unprovedSpan);
        }
      }
    }
    const preSettle: IAutoMovieResolvedPieces = {
      ...one,
      coordinates: [...joints.coordinates],
      still: joints.still.slice(),
    };
    const prior: IMadeMovement.ILedJoints | undefined = findPrior(
      body,
      interval.start,
      interval.end,
    );
    const sameAfter = (coord: number): boolean =>
      prior !== undefined &&
      joints.coordinates[coord] === prior.after.coordinates[coord] &&
      Object.is(joints.still[coord], prior.after.still[coord]);
    const sameBefore = (coord: number): boolean =>
      prior !== undefined &&
      preSettle.coordinates[coord] === prior.before.coordinates[coord] &&
      Object.is(preSettle.still[coord], prior.before.still[coord]);
    const stopped: Map<number, IAutoMovieStagedCurve> = new Map();
    const unproved: Map<number, IAutoMovieMotionInterval> = new Map(rangeUnproved);
    const settled: Set<number> = new Set();
    /** Lay one joint behind those on which it depends. */
    const settle = (coordinate: number): void => {
      if (settled.has(coordinate)) return;
      settled.add(coordinate);
      const law: ILedCoordinate | undefined = laws.get(coordinate);
      if (law !== undefined) law.leaders.forEach(settle);
      const { by } = rig.coordinates[coordinate]!;
      if (by !== null) settle(by.coordinate);
      if (
        prior !== undefined &&
        sameBefore(coordinate) &&
        (law === undefined || law.leaders.every(sameAfter)) &&
        (by === null || sameAfter(by.coordinate))
      ) {
        joints.coordinates[coordinate] = prior.after.coordinates[coordinate]!;
        joints.still[coordinate] = prior.after.still[coordinate]!;
        const priorStop = prior.stopped.get(coordinate);
        if (priorStop !== undefined) stopped.set(coordinate, priorStop);
        const priorOpen = prior.unproved?.get(coordinate);
        if (priorOpen !== undefined) unproved.set(coordinate, priorOpen);
        return;
      }
      if (law !== undefined) follow(law);
      if (by === null) return;
      const before: IAutoMovieStagedCurve | null = joints.coordinates[coordinate]!;
      const kept: IAutoMovieStagedCurve | Float64Array | null = keepOpened(
        by, coordinate, { ...joints, interval }, prescribedAt(timed, body, coordinate),
        coordinateTolerance(rig, coordinate, tolerance), stopSlack(rig, coordinate, tolerance),
      );
      if (kept === null) return;
      stopped.set(coordinate, before ?? standCurve("scalar", [joints.still[coordinate]!], interval));
      if (kept instanceof Float64Array) joints.still[coordinate] = kept[0]!;
      joints.coordinates[coordinate] = kept instanceof Float64Array ? null : kept;
    };
    let tablePiece: ReturnType<typeof prepareTablePieces> | null = null;
    const follow = (law: ILedCoordinate): void => {
      const { follower } = law;
      if (
        joints.coordinates[follower] === null && law.leaders.every((leader) => joints.coordinates[leader] === null)
      )
        return;
      const near: number = coordinateTolerance(rig, follower, tolerance);
      if (tablePiece === null && laws.size > 1 && law.coupling.type === "table" && !law.coupling.repeats)
        tablePiece = prepareTablePieces(laws.values());
      const spans: IAutoMovieMotionInterval[] = [];
      const led: IAutoMovieStagedCurve | Float64Array | null = followLed(
        rig, law, joints, interval, near, tolerance.time, tablePiece ?? undefined,
        (start, end): void => {
          spans.push({ start, end });
        },
        instants,
      );
      if (led === null) return;
      const begin = (
        curve: IAutoMovieStagedCurve | null,
        still: number,
      ): number =>
        curve === null ? still : readKnot.scalarValue(curve, interval.start, "right");
      const [stands, value]: readonly [boolean, number] = led instanceof Float64Array ? [true, led[0]!] : [false, begin(led, 0)];
      if (
        Math.abs(value - begin(joints.coordinates[follower]!, joints.still[follower]!)) > near
      )
        return;
      joints.still[follower] = value;
      joints.coordinates[follower] = stands ? null : (led as IAutoMovieStagedCurve);
      // A fit tells one span for all that it could not prove.
      for (const span of spans) unproved.set(follower, span);
    };
    for (const coordinate of [...laws.keys(), ...opened]) settle(coordinate);
    if (stopped.size > 0) tellStopped(body, stopped);
    const out: IAutoMovieResolvedPieces = { ...one, ...joints };
    if (recorded !== undefined) {
      let list = recorded.get(body);
      if (list === undefined) {
        list = [];
        recorded.set(body, list);
      }
      list.push({ interval, before: preSettle, after: out, stopped, ...(unproved.size > 0 && { unproved }) });
    }
    return out;
  });
  if (recorded !== undefined && tellLed !== undefined)
    for (const [body, list] of recorded) tellLed(body, list);
  return result;
}
