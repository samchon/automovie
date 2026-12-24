import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMoviePhysicsMassAssuming } from "@automovie/physics";

import type { IOutside } from "./IOutside";
import type { ITimed } from "./ITimed";
import { overlapInTime } from "./overlapInTime";
import { reachOf } from "./reachOf";

/**
 * Tell which bodies loose things push otherwise than their steps have counted.
 *
 * A force counts where it moves the balance of its body by more than the tolerance of a place: beside
 * the weight it tips a body by its share of the height. The measuring of an influence has the same bound.
 *
 * A body that no step of the leg moves is no answer, because nothing would come out otherwise.
 *
 * @param known What each step so far was settled with, by its number.
 * @param now What acts on the movement as it is.
 */
export function findLoaded(
  timed: ITimed,
  known: readonly (IOutside | undefined)[],
  now: IOutside,
): ILoaded | null {
  const { passes, staging, schedule: { seconds }, steps } = timed;
  const { distance } = staging.staging.tolerance;
  let found: ILoaded | null = null;
  for (const [step, outside] of known.entries()) {
    if (outside === undefined || outside.loads === now.loads) continue;
    for (const { body, from, to } of steps[step]!.stretches) {
      const { fixed, rig } = staging.bodies[body]!;
      if (fixed) continue;
      const time: IAutoMovieMotionInterval = {
        start: seconds[from]!,
        end: seconds[to]!,
      };
      const own = ({ loads }: IOutside): readonly IForce[] =>
        loads.flatMap(({ forces }) => forces).filter(
          (one) => one.body === body && overlapInTime(spanOf(one.force), time),
        );
      const [before, after]: readonly [readonly IForce[], readonly IForce[]] = [
        own(outside),
        own(now),
      ];
      if (before.length === 0 && after.length === 0) continue;
      const weight: number = rig.rig.links.reduce((sum, { mass, solids }) => sum + (mass ?? AutoMoviePhysicsMassAssuming.assume({ solids })).mass, 0) *
        STANDARD;
      const reach: number = reachOf(passes, rig);
      if (!(weight > 0)) continue;
      const borders: readonly number[] = [...new Set([time.start, time.end, ...[...before, ...after].flatMap((
        { force },
      ) => [...force.times])])]
        .filter((second) => time.start <= second && second <= time.end)
        .sort((a, b) => a - b);
      for (const [index, end] of borders.slice(1).entries()) {
        const start: number = borders[index]!;
        const second: number = (start + end) / 2;
        const about: IAutoMovieVector3 = placeOf(
          [...after, ...before].find(({ at }) => at !== undefined)?.at,
          second,
        );
        const [old, next] = [
          sumOf(before, second, about),
          sumOf(after, second, about),
        ];
        const force: number = AutoMovieGeometryVector3.distance(old.force, next.force) *
          (reach < Infinity ? reach : 1);
        const moment: number = AutoMovieGeometryVector3.distance(
          old.moment,
          next.moment,
        );
        const off: number = Math.max(force, moment) / weight;
        if (off <= distance) continue;
        found = found === null
          ? { step, bodies: [body], interval: { start, end }, off }
          : {
              step: Math.min(found.step, step),
              bodies: found.bodies.includes(body) ? found.bodies : [...found.bodies, body],
              interval: { start: Math.min(found.interval.start, start), end: Math.max(found.interval.end, end) },
              off: Math.max(found.off, off),
            };
      }
    }
  }
  return found;
}

type IForce = IOutside.IForce;

/** Metres per second squared by which a mass counts as a weight, whatever gravity the staging has. */
const STANDARD: number = 9.80665;

/** Bodies that were settled with other loads than those that they get. */
interface ILoaded {
  /** The first step that has settled one of them. */
  readonly step: number;

  /** Numbers of the bodies. */
  readonly bodies: readonly number[];

  /** Where their loads differ. */
  readonly interval: IAutoMovieMotionInterval;

  /** Metres by which the greatest difference moves the balance of its body. */
  readonly off: number;
}

function spanOf({ times }: IAutoMovieStagedCurve): IAutoMovieMotionInterval {
  return { start: times[0]!, end: times.at(-1)! };
}

/** The common force of some forces at a second, and their common moment about a place. */
function sumOf(
  forces: readonly IForce[],
  second: number,
  about: IAutoMovieVector3,
): { readonly force: IAutoMovieVector3; readonly moment: IAutoMovieVector3 } {
  const { add, cross, subtract } = AutoMovieGeometryVector3;
  let sum = { force: { x: 0, y: 0, z: 0 }, moment: { x: 0, y: 0, z: 0 } };
  for (const { force, moment, at } of forces) {
    const { start, end } = spanOf(force);
    if (second < start || end < second) continue;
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
