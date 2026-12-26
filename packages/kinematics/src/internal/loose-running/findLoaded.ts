import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryGravity,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { joinBodies } from "../least-work/joinBodies";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { askLed } from "../mass-leading/askLed";
import { findTipped } from "../mass-leading/findTipped";
import { massOfRig } from "../mass-leading/massOfRig";
import { reachOf } from "../mass-leading/reachOf";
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
  for (const [step, outside] of known.entries()) {
    if (outside === undefined || outside.loads === now.loads) continue;
    const stretches: readonly ILasting[] = steps[step]!.stretches.map(({ body, from, to }) => ({
      body, start: seconds[from]!, end: seconds[to]!,
    }));
    if (stretches.length === 0 || !readsForces(step, stretches)) continue;
    joined ??= joinBodies(staging);
    const hanging: readonly number[] = [...new Set(stretches.flatMap(({ body }) => joined![body]!))]
      .filter((body) => !stretches.some((one) => one.body === body));
    const whole: IAutoMovieMotionInterval = {
      start: Math.min(...stretches.map(({ start }) => start)),
      end: Math.max(...stretches.map(({ end }) => end)),
    };
    for (const { body, ...time } of [...stretches, ...hanging.map((body): ILasting => ({ body, ...whole }))]) {
      const { fixed, rig } = staging.bodies[body]!;
      if (fixed) continue;
      const own = ({ loads }: IOutside): readonly IForce[] =>
        loads.flatMap(({ forces }) => forces).filter(
          (one) => one.body === body && overlapInTime(spanOf(one.force), time),
        );
      const [before, after]: readonly [readonly IForce[], readonly IForce[]] = [
        own(outside),
        own(now),
      ];
      if (before.length === 0 && after.length === 0) continue;
      const weight: number = massOfRig(rig) *
        AutoMovieGeometryGravity.STANDARD;
      const reach: number = reachOf(passes, rig);
      if (!(weight > 0)) continue;
      const borders: readonly number[] = [...new Set([time.start, time.end, ...[...before, ...after].flatMap((
        { force },
      ) => [...force.times])])]
        .filter((second) => time.start <= second && second <= time.end)
        .sort((a, b) => a - b);
      // What acts alike in both changes nothing between them.
      const [parted, joined]: readonly [IActing, IActing] = [
        followForces(before.filter((one) => !after.includes(one))),
        followForces(after.filter((one) => !before.includes(one))),
      ];
      const middle: IAutoMovieStagedCurve | undefined = [...after, ...before].find(({ at }) => at !== undefined)?.at;
      for (const [index, end] of borders.slice(1).entries()) {
        const start: number = borders[index]!;
        const second: number = (start + end) / 2;
        const [gone, come]: readonly (readonly IForce[])[] = [parted(second), joined(second)];
        if (gone!.length === 0 && come!.length === 0) continue;
        const about: IAutoMovieVector3 = placeOf(middle, second);
        const [old, next] = [
          sumOf(gone!, second, about),
          sumOf(come!, second, about),
        ];
        const force: number = AutoMovieGeometryVector3.distance(old.force, next.force) *
          (reach < Infinity ? reach : SIZE_WITHOUT_REACH);
        const moment: number = AutoMovieGeometryVector3.distance(
          old.moment,
          next.moment,
        );
        const off: number = Math.max(force, moment) / weight;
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

function spanOf({ times }: IAutoMovieStagedCurve): IAutoMovieMotionInterval {
  return { start: times[0]!, end: times.at(-1)! };
}

/** Go along some forces in order of time, so that each of them comes and goes once. */
function followForces(forces: readonly IForce[]): IActing {
  const waiting: readonly IForce[] = [...forces].sort((a, b) => a.force.times[0]! - b.force.times[0]!);
  let [next, acting]: [number, readonly IForce[]] = [0, []];
  return (second) => {
    const first: number = next;
    while (next < waiting.length && waiting[next]!.force.times[0]! <= second) ++next;
    acting = [...acting, ...waiting.slice(first, next)].filter(({ force }) => second <= force.times.at(-1)!);
    return acting;
  };
}

/** The common force of the forces that act at a second, and their common moment about a place. */
function sumOf(
  forces: readonly IForce[],
  second: number,
  about: IAutoMovieVector3,
): { readonly force: IAutoMovieVector3; readonly moment: IAutoMovieVector3 } {
  const { add, cross, subtract } = AutoMovieGeometryVector3;
  let sum = { force: { x: 0, y: 0, z: 0 }, moment: { x: 0, y: 0, z: 0 } };
  for (const { force, moment, at } of forces) {
    const own: IAutoMovieVector3 = placeOf(force, second);
    const arm: IAutoMovieVector3 = at === undefined
      ? { x: 0, y: 0, z: 0 }
      : subtract(placeOf(at, second), about);
    sum =
      { force: add(sum.force, own), moment: add(add(sum.moment, cross(arm, own)), placeOf(moment ?? undefined, second)) };
  }
  return sum;
}

/** Three numbers of a curve at a second, or zeros without one. */
function placeOf(
  curve: IAutoMovieStagedCurve | undefined,
  second: number,
): IAutoMovieVector3 {
  if (curve === undefined) return { x: 0, y: 0, z: 0 };
  const values: Float64Array = new Float64Array(3);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(
    curve,
    second,
    "right",
    values,
  );
  return { x: values[0]!, y: values[1]!, z: values[2]! };
}
