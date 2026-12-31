import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryGravity,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { joinBodies } from "../least-work/joinBodies";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { askLed } from "../mass-leading/askLed";
import { findTipped } from "../mass-leading/findTipped";
import { massOfRig } from "../mass-leading/massOfRig";
import { reachOf } from "../mass-leading/reachOf";
import { appliedTerms } from "../mass-movement/appliedTerms";
import { listCurveKnots } from "../mass-movement/listCurveKnots";
import { peakMagnitude } from "../mass-movement/peakMagnitude";
import type { IOutside } from "../outside-influence/IOutside";
import { SIZE_WITHOUT_REACH } from "../outside-influence/SIZE_WITHOUT_REACH";
import { overlapInTime } from "../schedule-setting/overlapInTime";

/**
 * Tell which steps would come out otherwise with what loose things push, and by which bodies.
 *
 * Only two things of a step read a force: the way of a mass, and whether contacts bear a body. So a step
 * that has moved no mass and whose bodies stand under the true forces too comes out as it is. What pushes
 * a body reaches all that hang together with it.
 *
 * A force counts where it moves the balance of its body by more than the tolerance of a place: beside
 * the weight it tips a body by its share of the height. The measuring of an influence has the same bound.
 * The weight is that under standard gravity, whatever gravity the staging has.
 *
 * @param known What each step so far was settled with, by its number.
 * @param movement The movement as it is, with what acts on it.
 * @param checked What the last look has found, which counts what acts now.
 */
export function findLoaded(
  timed: ITimed,
  known: readonly (IOutside | undefined)[],
  { outside: now, masses }: Pick<IMovement, "outside" | "masses">,
  checked: AutoMovieKinematicsBaseChecking.IChecked,
): ILoaded | null {
  const { passes, staging, schedule: { seconds }, steps } = timed;
  const { distance } = staging.staging.tolerance;
  let joined: ReturnType<typeof joinBodies> | null = null;
  let found: ILoaded | null = null;
  const forcesByOutside: Map<IOutside, Map<number, IForce[]>> = new Map();
  const forcesOf = (outside: IOutside, body: number): readonly IForce[] => {
    let byBody: Map<number, IForce[]> | undefined = forcesByOutside.get(outside);
    if (byBody === undefined) {
      byBody = new Map();
      const { loads } = outside;
      for (let i: number = 0; i < loads.length; ++i) {
        const { forces } = loads[i]!;
        for (let j: number = 0; j < forces.length; ++j) {
          const force: IForce = forces[j]!;
          let list: IForce[] | undefined = byBody.get(force.body);
          if (list === undefined) {
            list = [];
            byBody.set(force.body, list);
          }
          list.push(force);
        }
      }
      forcesByOutside.set(outside, byBody);
    }
    return byBody.get(body) ?? [];
  };
  for (const [step, outside] of known.entries()) {
    if (outside === undefined || outside.loads === now.loads) continue;
    const stretches: readonly ILasting[] = steps[step]!.stretches.map(
      ({ body, from, to }) => ({
        body,
        start: seconds[from]!,
        end: seconds[to]!,
      }),
    );
    if (stretches.length === 0 || !readsForces(step, stretches)) continue;
    joined ??= joinBodies(staging);
    const stretchBodies: Set<number> = new Set();
    let wholeStart: number = Infinity;
    let wholeEnd: number = -Infinity;
    for (let i: number = 0; i < stretches.length; ++i) {
      const s: ILasting = stretches[i]!;
      stretchBodies.add(s.body);
      if (s.start < wholeStart) wholeStart = s.start;
      if (s.end > wholeEnd) wholeEnd = s.end;
    }
    const hangingSet: Set<number> = new Set();
    for (const body of stretchBodies) {
      for (const other of joined[body]!)
        if (!stretchBodies.has(other)) hangingSet.add(other);
    }
    const targets: ILasting[] = [...stretches];
    for (const body of hangingSet)
      targets.push({ body, start: wholeStart, end: wholeEnd });
    for (let t: number = 0; t < targets.length; ++t) {
      const { body, start: timeStart, end: timeEnd } = targets[t]!;
      const time: IAutoMovieMotionInterval = { start: timeStart, end: timeEnd };
      const { fixed, rig } = staging.bodies[body]!;
      if (fixed) continue;
      const own = (source: IOutside): readonly IForce[] => {
        const list: readonly IForce[] = forcesOf(source, body);
        if (list.length === 0) return list;
        const matched: IForce[] = [];
        for (let i: number = 0; i < list.length; ++i) {
          const one: IForce = list[i]!;
          if (overlapInTime(spanOf(one.force), time)) matched.push(one);
        }
        return matched;
      };
      const [before, after]: readonly [readonly IForce[], readonly IForce[]] = [
        own(outside),
        own(now),
      ];
      if (before.length === 0 && after.length === 0) continue;
      const weight: number = massOfRig(rig, passes.weighRig?.(rig).masses) *
        AutoMovieGeometryGravity.STANDARD;
      const reach: number = reachOf(passes, rig);
      if (weight <= 0) continue;
      const borderSet: Set<number> = new Set([time.start, time.end]);
      for (const list of [before, after]) {
        for (let i: number = 0; i < list.length; ++i) {
          const { force, moment, at } = list[i]!;
          for (const curve of [force, moment, at]) {
            if (!curve) continue;
            for (const second of listCurveKnots(curve, time.start, time.end))
              if (time.start <= second && second <= time.end) borderSet.add(second);
          }
        }
      }
      const borders: readonly number[] = [...borderSet].sort((a, b) => a - b);
      // What acts alike in both changes nothing between them.
      const beforeSet: Set<IForce> = new Set(before);
      const afterSet: Set<IForce> = new Set(after);
      const [parted, joinedForces]: readonly [IActing, IActing] = [
        followForces(before.filter((one) => !afterSet.has(one))),
        followForces(after.filter((one) => !beforeSet.has(one))),
      ];
      let middle: IAutoMovieStagedCurve | undefined;
      for (let i: number = 0; i < after.length; ++i)
        if (after[i]!.at !== undefined) {
          middle = after[i]!.at;
          break;
        }
      if (middle === undefined)
        for (let i: number = 0; i < before.length; ++i)
          if (before[i]!.at !== undefined) {
            middle = before[i]!.at;
            break;
          }
      for (let index: number = 0; index + 1 < borders.length; ++index) {
        const start: number = borders[index]!;
        const end: number = borders[index + 1]!;
        const gone = parted(start);
        const come = joinedForces(start);
        if (!gone.length && !come.length) continue;
        const span = { begin: start, end };
        const old = appliedTerms(gone, middle, span);
        const next = appliedTerms(come, middle, span);
        const difference = (key: "force" | "moment"): number =>
          peakMagnitude(
            old[key].map((term, i) =>
              AutoMovieGeometryVector3.subtract(term, next[key][i]!),
            ),
          );
        const force = difference("force") *
          (reach < Infinity ? reach : SIZE_WITHOUT_REACH);
        const off = Math.max(force, difference("moment")) / weight;
        if (off <= distance) continue;
        found = found === null
          ? { step, bodies: [body], interval: { start, end }, off }
          : {
              step: found.step,
              bodies: found.bodies.includes(body) ? found.bodies : [...found.bodies, body],
              interval: { start: Math.min(found.interval.start, start), end: Math.max(found.interval.end, end) },
              off: Math.max(found.off, off),
            };
      }
    }
  }
  return found;

  /** Whether a step has moved a mass, or would, because a body of it tips over under what acts now. */
  function readsForces(step: number, stretches: readonly ILasting[]): boolean {
    return masses.some(({ bodies, interval }) => stretches.some((one) => bodies.includes(one.body) && overlapInTime(interval, one))) ||
      askLed(timed, step).length > 0 ||
      findTipped(timed, step, checked, []).violations.length > 0;
  }
}

/** A body over some seconds. */
interface ILasting extends IAutoMovieMotionInterval {
  readonly body: number;
}

type IForce = IOutside.IForce;

/** The forces that act at a second. The seconds of its calls never go back. */
type IActing = (second: number) => readonly IForce[];

/** Steps that were settled with other loads than those that their bodies get. */
interface ILoaded {
  /** Number of the first of them. All steps before it stand. */
  readonly step: number;

  /** Numbers of the bodies that are pushed. */
  readonly bodies: readonly number[];

  /** Where their loads differ. */
  readonly interval: IAutoMovieMotionInterval;

  /** Metres by which the greatest difference moves the balance of its body. */
  readonly off: number;
}

function spanOf(
  { times, repeats }: IAutoMovieStagedCurve,
): IAutoMovieMotionInterval {
  return {
    start: times[0]!,
    end: AutoMovieGeometryCubicPieceOperations.curveKnotSecond(
      times,
      times.length - 1,
      (repeats?.count ?? 1) - 1,
    ),
  };
}

/** Go along some forces in order of time, so that each of them comes and goes once. */
function followForces(forces: readonly IForce[]): IActing {
  const waiting: readonly IForce[] = [...forces].sort(
    (a, b) => a.force.times[0]! - b.force.times[0]!,
  );
  let [next, acting]: [number, readonly IForce[]] = [0, []];
  return (second) => {
    const first: number = next;
    while (next < waiting.length && waiting[next]!.force.times[0]! <= second)
      ++next;
    acting =
      [...acting, ...waiting.slice(first, next)].filter(({ force }) => second < spanOf(force).end);
    return acting;
  };
}
