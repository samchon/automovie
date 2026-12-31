import type { IAutoMovieVector3 } from "@automovie/interface";

import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { writeSineCosine } from "../binary64/binary64Operations/writeSineCosine";
import { DEG2RAD } from "../rotation/quaternion/DEG2RAD";
import { RAD2DEG } from "../rotation/quaternion/RAD2DEG";
import { addScaled, cross, distance, dot, subtract } from "../vectors/vector3";
import { VISUAL_APPROXIMATION_POLICY } from "../visual-tolerance/VISUAL_APPROXIMATION_POLICY";
import type { IGuideSeparation } from "./IGuideSeparation";
import type { IGuideStep } from "./IGuideStep";
import { boundGuideReach } from "./boundGuideReach";

/** Metres by which a greatest distance past the gap may stay unknown. No picture shows it. */
const RESOLUTION: number = 1e-5;

/** Poses looked at for each step before the search ends without an answer. */
const POSES_PER_STEP: number = 512;

/** Rounds in which every step moves once to where it parts the ends most. */
const ROUNDS: number = 32;

/**
 * Measure the greatest distance of two points that a way of joints carries.
 *
 * With every other step held, the distance is a sine of a turn and grows to one end of a
 * slide, so one step is read by formula. More steps cannot reach past the shortest chain
 * over their lines, which answers for turns that are free. Where a stop holds them back,
 * the travel is divided into spans. The value, the slopes and the greatest curvature at the
 * middle of a span bound the distance in it, and only a span is halved that may exceed
 * `gap`, or the greatest distance found once that exceeds `gap`. `gap` alone decides whether
 * the ends part too far. How closely the greatest distance is told follows only after that.
 *
 * @param steps Folded steps from `from` to `to`.
 * @param gap Distance that the ends may reach. Below it the greatest one is not asked for.
 */
export function measureGuideSeparation(
  steps: readonly IGuideStep[],
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  gap: number,
): IGuideSeparation {
  if (steps.length === 0) {
    const apart: number = distance(from, to);
    return { greatest: apart, bound: apart, settled: true, poses: 0 };
  }
  const trig: Float64Array = new Float64Array(2);
  const preparedSteps: readonly IPreparedStep[] = steps.map((step): IPreparedStep => {
    const [least, most]: readonly [number, number] = step.range;
    if (!step.turns) {
      return {
        step,
        least,
        most,
        cosLeast: 1,
        sinLeast: 0,
        cosMost: 1,
        sinMost: 0,
      };
    }
    writeSineCosine(least * DEG2RAD, trig, 0);
    const sinLeast: number = trig[0]!;
    const cosLeast: number = trig[1]!;
    writeSineCosine(most * DEG2RAD, trig, 0);
    return {
      step,
      least,
      most,
      cosLeast,
      sinLeast,
      cosMost: trig[1]!,
      sinMost: trig[0]!,
    };
  });
  if (steps.length === 1) {
    const only: IPreparedStep = preparedSteps[0]!;
    const chosen: number = farthest(only, to, from, only.least);
    const apart: number = distance(moveValue(only.step, -chosen, from, trig), to);
    return { greatest: apart, bound: apart, settled: true, poses: 1 };
  }
  const levers: readonly number[] = readLevers(preparedSteps, to);
  const centre: readonly number[] = preparedSteps.map(({ least, most }) => (least + most) / 2);
  const stepCos: Float64Array = new Float64Array(steps.length);
  const stepSin: Float64Array = new Float64Array(steps.length);
  let poses: number = 0;
  let greatest: number = 0;
  climb([...centre], carried(centre));

  const reach: number = boundGuideReach(steps, from, to, Math.max(gap, greatest));
  let settled: boolean = true;
  let bound: number = 0;
  const open: ISpan[] = [
    look(
      centre,
      preparedSteps.map(({ step: { turns }, least, most }) =>
        turns ? Math.min(180, (most - least) / 2) : (most - least) / 2),
    ),
  ];
  for (let span: ISpan | undefined = open.pop(); span; span = open.pop()) {
    if (span.bound <= (greatest > gap ? greatest + unknown() : gap)) {
      bound = Math.max(bound, span.bound);
      continue;
    }
    // Both halves are looked at, and the way up from each, or neither is.
    if (poses + 2 * (1 + ROUNDS) > POSES_PER_STEP * steps.length) {
      settled = false;
      for (const left of [span, ...open]) bound = Math.max(bound, left.bound);
      break;
    }
    const [low, high]: readonly [ISpan, ISpan] = halve(span);
    // The half that may reach farther is looked at first.
    if (low.bound > high.bound) open.push(high, low);
    else open.push(low, high);
  }
  return { greatest, bound: Math.max(bound, greatest), settled, poses };

  /** Halve a span along the step that moves the point most in it. */
  function halve({ middle: at, half }: ISpan): readonly [ISpan, ISpan] {
    let widest: number = 0;
    let most: number = -1;
    for (const [i, one] of half.entries()) {
      const by: number = sway(i, one);
      if (by <= most) continue;
      most = by;
      widest = i;
    }
    const share: number = half[widest]! / 2;
    const less: readonly number[] = half.map((value, i) => (i === widest ? share : value));
    const beside = (by: number): readonly number[] =>
      at.map((value, i) => (i === widest ? value + by : value));
    return [look(beside(-share), less), look(beside(share), less)];
  }

  /** Farthest way of the point when one step leaves the middle of its span. */
  function sway(i: number, half: number): number {
    return steps[i]!.turns ? levers[i]! * half * DEG2RAD : half;
  }

  /**
   * Move one step after the other to where it parts the ends most, as long as they part.
   *
   * @param start Where `to` stands before each step at `values`.
   */
  function climb(values: number[], start: readonly IAutoMovieVector3[]): void {
    for (let round: number = 0; round < ROUNDS; ++round) {
      ++poses;
      const points: readonly IAutoMovieVector3[] = round === 0 ? start : carried(values);
      let target: IAutoMovieVector3 = from;
      for (let i: number = 0; i < preparedSteps.length; ++i) {
        const prepared: IPreparedStep = preparedSteps[i]!;
        const chosen: number = farthest(prepared, points[i]!, target, values[i]!);
        values[i] = chosen;
        target = moveValue(prepared.step, -chosen, target, trig);
      }
      const apart: number = distance(target, to);
      const gain: number = apart - greatest;
      if (gain > 0) greatest = apart;
      if (gain <= unknown() / ROUNDS || steps.length === 1) return;
    }
  }

  /**
   * Metres by which the greatest distance found may fall short of the true one.
   *
   * Below 2 mm the permitted share of a size is less than `RESOLUTION`.
   */
  function unknown(): number {
    return Math.min(RESOLUTION, VISUAL_APPROXIMATION_POLICY.maxRelativeSize * greatest);
  }

  /** Where `to` stands before each step, with the steps after it at their values. */
  function carried(values: readonly number[]): readonly IAutoMovieVector3[] {
    const points: IAutoMovieVector3[] = new Array<IAutoMovieVector3>(steps.length);
    let point: IAutoMovieVector3 = to;
    for (let i: number = steps.length - 1; i >= 0; --i) {
      points[i] = point;
      const step: IGuideStep = preparedSteps[i]!.step;
      if (step.turns) {
        writeSineCosine(values[i]! * DEG2RAD, trig, 0);
        stepSin[i] = trig[0]!;
        stepCos[i] = trig[1]!;
        if (i > 0) point = moveTrig(step, stepCos[i]!, stepSin[i]!, point);
      } else if (i > 0) {
        point = addScaled(point, step.axis, values[i]!);
      }
    }
    return points;
  }

  /** Read the middle of a span and bound the distance in all of it. */
  function look(at: readonly number[], half: readonly number[]): ISpan {
    ++poses;
    const points: readonly IAutoMovieVector3[] = carried(at);
    let target: IAutoMovieVector3 = from;
    let slope: number = 0;
    let bend: number = 0;
    let chord: number = 0;
    let arc: number = 0;
    // Turns of the steps before this one, which bend the way of this one.
    let turned: number = 0;
    for (let i: number = 0; i < preparedSteps.length; ++i) {
      const step: IGuideStep = preparedSteps[i]!.step;
      const moved: IAutoMovieVector3 =
        i > 0
          ? points[i - 1]!
          : step.turns
            ? moveTrig(step, stepCos[0]!, stepSin[0]!, points[0]!)
            : addScaled(points[0]!, step.axis, at[0]!);
      const way: IAutoMovieVector3 = step.turns
        ? cross(step.axis, subtract(moved, step.origin))
        : step.axis;
      const by: number = step.turns ? half[i]! * DEG2RAD : half[i]!;
      const most: number = sway(i, half[i]!);
      slope += Math.abs(dot(subtract(moved, target), way)) * by;
      bend += most * (turned + (step.turns ? by / 2 : 0));
      if (step.turns) turned += by;
      arc += most;
      chord += step.turns ? Math.min(most, 2 * levers[i]!) : most;
      target = step.turns
        ? moveTrig(step, stepCos[i]!, -stepSin[i]!, target)
        : addScaled(target, step.axis, -at[i]!);
    }
    const apart: number = distance(target, to);
    if (apart > greatest) climb([...at], points);
    return {
      middle: at,
      half,
      bound: Math.min(
        reach,
        apart + chord,
        Math.sqrt(apart * apart + 2 * slope + 2 * apart * bend + arc * arc),
      ),
    };
  }
}

/** A span of the travel of every step, and a distance that the ends never exceed in it. */
interface ISpan {
  readonly middle: readonly number[];
  readonly half: readonly number[];
  readonly bound: number;
}

interface IPreparedStep {
  readonly step: IGuideStep;
  readonly least: number;
  readonly most: number;
  readonly cosLeast: number;
  readonly sinLeast: number;
  readonly cosMost: number;
  readonly sinMost: number;
}

/** Farthest that the point carried by each step can stand from its line. */
function readLevers(
  steps: readonly IPreparedStep[],
  to: IAutoMovieVector3,
): readonly number[] {
  const levers: number[] = new Array<number>(steps.length);
  let from: IAutoMovieVector3 = to;
  let lever: number = 0;
  for (let i: number = steps.length - 1; i >= 0; --i) {
    const { step: { turns, origin, axis }, least, most } = steps[i]!;
    if (turns) {
      // Any point on the turn line is fixed by the turn; projecting `from` onto the line
      // avoids inflating the lever radius by arbitrary axial offsets along `axis`.
      const nearest: IAutoMovieVector3 = addScaled(
        origin,
        axis,
        dot(axis, subtract(from, origin)),
      );
      lever += distance(from, nearest);
      levers[i] = lever;
      from = nearest;
    } else {
      levers[i] = lever;
      lever += Math.max(Math.abs(least), Math.abs(most));
    }
  }
  return levers;
}

function moveTrig(
  { origin, axis }: IGuideStep,
  cosine: number,
  sine: number,
  point: IAutoMovieVector3,
): IAutoMovieVector3 {
  const arm: IAutoMovieVector3 = subtract(point, origin);
  // Rodrigues via orthogonal increments: avoids dot(axis, arm) * (1 - cos) overflow on huge
  // axial coordinates, and splits cosine >= 0 vs cosine < 0 so |1 - cos| <= 1 or |cos| <= 1
  // never doubles a 1e308 radial coordinate into Infinity at 180 degrees.
  const side: IAutoMovieVector3 = cross(axis, arm);
  const negPerp: IAutoMovieVector3 = cross(axis, side);
  if (cosine >= 0) {
    const oneMinusCos: number = 1 - cosine;
    return {
      x: point.x + negPerp.x * oneMinusCos + side.x * sine,
      y: point.y + negPerp.y * oneMinusCos + side.y * sine,
      z: point.z + negPerp.z * oneMinusCos + side.z * sine,
    };
  }
  return {
    x: (point.x + negPerp.x) - negPerp.x * cosine + side.x * sine,
    y: (point.y + negPerp.y) - negPerp.y * cosine + side.y * sine,
    z: (point.z + negPerp.z) - negPerp.z * cosine + side.z * sine,
  };
}

function moveValue(
  step: IGuideStep,
  value: number,
  point: IAutoMovieVector3,
  trig: Float64Array,
): IAutoMovieVector3 {
  if (!step.turns) return addScaled(point, step.axis, value);
  writeSineCosine(value * DEG2RAD, trig, 0);
  return moveTrig(step, trig[1]!, trig[0]!, point);
}

/** The value of one step that carries `point` farthest from `target`. */
function farthest(
  {
    step: { turns, origin, axis },
    least,
    most,
    cosLeast,
    sinLeast,
    cosMost,
    sinMost,
  }: IPreparedStep,
  point: IAutoMovieVector3,
  target: IAutoMovieVector3,
  present: number,
): number {
  if (!turns) {
    const along: number = dot(axis, subtract(point, target));
    return Math.abs(least + along) > Math.abs(most + along) ? least : most;
  }
  const arm: IAutoMovieVector3 = subtract(point, origin);
  const aim: IAutoMovieVector3 = subtract(target, origin);
  // Project both vectors perpendicular to the unit axis via cross products so
  // large shared axial offsets cannot cancel in dot(arm, aim) - (k·arm)(k·aim).
  const kCrossArm: IAutoMovieVector3 = cross(axis, arm);
  const kCrossAim: IAutoMovieVector3 = cross(axis, aim);
  const maxArm: number = Math.max(Math.abs(kCrossArm.x), Math.abs(kCrossArm.y), Math.abs(kCrossArm.z));
  const maxAim: number = Math.max(Math.abs(kCrossAim.x), Math.abs(kCrossAim.y), Math.abs(kCrossAim.z));
  if (maxArm === 0 || maxAim === 0) return present;
  // Divide directly rather than multiplying by 1 / max, avoiding subnormal reciprocal overflow.
  const ax: number = kCrossArm.x / maxArm;
  const ay: number = kCrossArm.y / maxArm;
  const az: number = kCrossArm.z / maxArm;
  const bx: number = kCrossAim.x / maxAim;
  const by: number = kCrossAim.y / maxAim;
  const bz: number = kCrossAim.z / maxAim;
  // (k × aim) × k = aim - (k · aim) k = aim_perp, scaled by invAim.
  const px: number = by * axis.z - bz * axis.y;
  const py: number = bz * axis.x - bx * axis.z;
  const pz: number = bx * axis.y - by * axis.x;
  const even: number = ax * bx + ay * by + az * bz;
  const odd: number = ax * px + ay * py + az * pz;
  if (even === 0 && odd === 0) return present;
  const opposite: number = atan2Binary64(-odd, -even) * RAD2DEG;
  const inside: number = opposite + 360 * Math.ceil((least - opposite) / 360);
  if (inside <= most) return inside;
  return even * cosLeast + odd * sinLeast < even * cosMost + odd * sinMost
    ? least
    : most;
}
