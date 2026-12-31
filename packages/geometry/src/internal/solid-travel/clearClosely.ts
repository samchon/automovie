import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { adjacentFloat64 } from "../binary64/binary64Operations";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { representableBinary64 } from "../binary64/representableBinary64";
import {
  MOTION_KEY_ZERO,
  addMotionKeyFractions,
  compareMotionKeyFractions,
  makeMotionKeyFraction,
  multiplyMotionKeyFractions,
  roundMotionKeyFraction,
  scaleMotionKeyFraction,
  sqrtMotionKeyFraction,
  subtractMotionKeyFractions,
  toMotionKeyFraction,
  type IMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import { integerSqrt } from "../exact-polynomials/motionKeyFraction/integerSqrt";
import type { ISurfaceGap } from "../surface-gap/ISurfaceGap";
import type { ISurfaceGapWorkspace } from "../surface-gap/ISurfaceGapWorkspace";
import type { ITraveller } from "./ITraveller";
import { VECTOR_ERROR } from "./VECTOR_ERROR";
import { arcError } from "./arcError";
import { farthestCorner } from "./farthestCorner";
import { linearCentre } from "./linearCentre";
import { readFacing } from "./readFacing";
import { rotateFractions } from "./rotateFractions";
import { surfaceSize } from "./surfaceSize";

type Vector = readonly IMotionKeyFraction[];

/** How far a solid reaches along a direction, less its radius, and the square of the direction across its disc. */
interface IEnd {
  readonly along: IMotionKeyFraction;
  readonly across: IMotionKeyFraction;
}

/**
 * Take the step of {@link clearTravel} from a second at which its rounding hides the margin.
 *
 * The bound along the direction and its change are exact here. All that is rounded grows with the time that
 * passes, so a step can be as short as the gap asks. It goes by the speed along the direction, so a body that
 * slides past another is not held to its whole speed.
 *
 * @returns The last second up to which they are proven apart, `from` where nothing is.
 */
export function clearClosely(
  first: ITraveller,
  own: ITraveller.ISolid,
  second: ITraveller,
  other: ITraveller.ISolid,
  from: number,
  to: number,
  margin: number,
  work: ISurfaceGapWorkspace,
  out: ISurfaceGap,
): number {
  const [sizeA, sizeB]: readonly [number, number] = [surfaceSize(first, own, from), surfaceSize(second, other, from)];
  if (!(sizeA + sizeB < Infinity)) return from;
  const a: IAutoMovieRigidTransform = first.place(from);
  const b: IAutoMovieRigidTransform = second.place(from);
  const apart: Vector = apartAt(from);
  const [x, y, z]: number[] = apart.map((value) => roundMotionKeyFraction(value));
  if (![x!, y!, z!].every(representableBinary64)) return from;
  if (!readFacing(own, a.rotation, other, b.rotation, { x: x!, y: y!, z: z! }, work, out)) return from;
  const facing: number[] = [out.normal.x, out.normal.y, out.normal.z];
  if (!facing.every(representableBinary64)) return from;
  const normal: Vector = facing.map(toMotionKeyFraction);
  const back: Vector = normal.map((value) => scaleMotionKeyFraction(value, -1n));
  const length: IMotionKeyFraction = rootAbove(dot(normal, normal));
  const endA: IEnd | null = endOf(own, a, normal);
  const endB: IEnd | null = endOf(other, b, back);
  if (!endA || !endB) return from;
  // Both turns and both discs are what no exact number holds.
  const around: IMotionKeyFraction = [
    own.body.cores?.[0]?.radius ?? 0, other.body.cores?.[0]?.radius ?? 0, own.body.spread, other.body.spread,
    arcError(a.rotation, own.reach), arcError(b.rotation, other.reach), margin,
  ].reduce((sum, value) => addMotionKeyFractions(sum, toMotionKeyFraction(value)), MOTION_KEY_ZERO);
  const discs: IMotionKeyFraction = addMotionKeyFractions(discOf(own, endA), discOf(other, endB));
  const spare: number = roundMotionKeyFraction(subtractMotionKeyFractions(subtractMotionKeyFractions(subtractMotionKeyFractions(dot(normal, apart), endA.along), endB.along),
    addMotionKeyFractions(multiplyMotionKeyFractions(around, length), discs)), -1);
  if (!(spare > 0 && spare < Infinity)) return from;
  const [turnA, turnB]: readonly [Float64Array, Float64Array] = [new Float64Array(3), new Float64Array(3)];
  let best: number = from;
  let until: number = to;
  // The chord to a late second follows corners that do not lead yet. A nearer one goes further.
  for (let look: number = 0; look < LOOKS; ++look) {
    const next: number = step(endA, endB);
    if (next <= best) break;
    best = next;
    const nearer: number = from + 4 * (best - from);
    if (!(nearer < until)) break;
    until = nearer;
  }
  return best;

  function step(nowA: IEnd, nowB: IEnd): number {
    if (!first.sweep(from, until, turnA) || !second.sweep(from, until, turnB)) return from;
    const [offA, offB]: readonly [number, number] = [errorOf(first), errorOf(second)];
    const [angleA, angleB]: readonly [number, number] = [angleOf(turnA) + offA, angleOf(turnB) + offB];
    const thenA: IEnd | null = angleA === 0 ? nowA : endOf(own, a, turned(normal, turnA));
    const thenB: IEnd | null = angleB === 0 ? nowB : endOf(other, b, turned(back, turnB));
    if (!thenA || !thenB) return from;
    const shift: IMotionKeyFraction = dot(normal, apartAt(until).map((value, i) => subtractMotionKeyFractions(value, apart[i]!)));
    const moved: number = roundMotionKeyFraction(subtractMotionKeyFractions(subtractMotionKeyFractions(shift, subtractMotionKeyFractions(thenA.along, nowA.along)), subtractMotionKeyFractions(thenB.along, nowB.along)), -1);
    const lost: number = growth(own, nowA, thenA) + growth(other, nowB, thenB) + 2 * (offA * sizeA + offB * sizeB);
    const change: number = moved - lost - SLACK * (Math.abs(moved) + Math.abs(lost));
    // The sphere around each corner grows with the square of the turn like the corner itself, and both lie within the size.
    const bend: number = (1 + SLACK) * (angleA * angleA * sizeA + angleB * angleB * sizeB) / 2;
    if (holds(1)) return until;
    let share: number;
    if (bend === 0) {
      if (change >= 0) return from;
      share = spare / -change;
    } else {
      const scale: number = Math.max(Math.abs(change), bend, spare);
      const sc: number = change / scale;
      const sb: number = bend / scale;
      const ss: number = spare / scale;
      const root: number = Math.sqrt(sc * sc + 4 * sb * ss);
      share = sc > 0 ? (sc + root) / (2 * sb) : (2 * ss) / (root - sc);
    }
    const reached: number = from + share * SHORT * (until - from);
    if (!(reached > from && reached < until)) return from;
    // Where the step is only some ticks long, rounding it up can pass the root.
    return [reached, adjacentFloat64(reached, false)].find((time) =>
      time > from && holds((time - from) / (until - from))) ?? from;

    function holds(part: number): boolean {
      const [move, curve]: readonly [number, number] = [part * change, bend * part * part];
      return spare + move - curve > SLACK * (spare + Math.abs(move) + curve);
    }

    /** Error of the turn that is asked. It is stated for the whole pace, whose vector is even in time. */
    function errorOf(traveller: ITraveller): number {
      if (traveller.angularSpeed(from) === 0) return 0;
      const index: number = traveller.passed(from);
      const duration: number = traveller.stops[index + 1]!.time - traveller.stops[index]!.time;
      return duration < Infinity ? VECTOR_ERROR * Math.min(1, (until - from) / duration) : VECTOR_ERROR;
    }
  }

  function apartAt(time: number): Vector {
    const one: Vector = linearCentre(first, ORIGIN, time, time)![0];
    return linearCentre(second, ORIGIN, time, time)![0].map((value, i) => subtractMotionKeyFractions(value, one[i]!));
  }
}

function endOf(solid: ITraveller.ISolid, { rotation }: IAutoMovieRigidTransform, direction: Vector): IEnd | null {
  let along: IMotionKeyFraction = MOTION_KEY_ZERO;
  let axes: Vector = rotateFractions(rotation, direction, true);
  if (solid.source.kind !== "terrain") {
    const { position, rotation: local } = solid.source.transform;
    along = dot(axes, [position.x, position.y, position.z].map(toMotionKeyFraction));
    axes = rotateFractions(local, axes, true);
  }
  const { body } = solid;
  if (body.floor !== null && axes[1]!.numerator < 0n) return null;
  const [x, y, z]: number[] = axes.map((value) => roundMotionKeyFraction(value));
  const near: number[] = [];
  const size: number = body.reach + Math.abs(body.centre[0]!) + Math.abs(body.centre[1]!) + Math.abs(body.centre[2]!);
  farthestCorner(body, x!, y!, z!, near, SLACK * size);
  const points: Float64Array = body.cores?.[0]?.vertices ?? body.corners;
  let most: IMotionKeyFraction | undefined;
  for (const at of near) {
    const height: IMotionKeyFraction = dot(axes, [points[at]!, points[at + 1]!, points[at + 2]!].map(toMotionKeyFraction));
    if (!most || compareMotionKeyFractions(height, most) > 0) most = height;
  }
  return most ? {
    along: addMotionKeyFractions(along, most),
    across: solid.source.kind === "cylinder" ? addMotionKeyFractions(multiplyMotionKeyFractions(axes[0]!, axes[0]!), multiplyMotionKeyFractions(axes[2]!, axes[2]!)) : MOTION_KEY_ZERO,
  } : null;
}

function discOf({ source }: ITraveller.ISolid, { across }: IEnd): IMotionKeyFraction {
  return source.kind === "cylinder" ? multiplyMotionKeyFractions(toMotionKeyFraction(source.radius), rootAbove(across)) : MOTION_KEY_ZERO;
}

/** Metres by which the end of a disc moves on. The difference of the squares is exact, so the root loses nothing. */
function growth({ source }: ITraveller.ISolid, now: IEnd, then: IEnd): number {
  if (source.kind !== "cylinder") return 0;
  const more: number = roundMotionKeyFraction(subtractMotionKeyFractions(then.across, now.across), 1);
  return more === 0 ? 0 : (source.radius * more) / (sqrtMotionKeyFraction(then.across, 0) + sqrtMotionKeyFraction(now.across, 0));
}

/** The direction n + n × w in which the far end of a turn is the end of the solid as it stands. */
function turned(direction: Vector, turn: Float64Array): Vector {
  const w: Vector = Array.from(turn, toMotionKeyFraction);
  return direction.map((value, i) => {
    const [j, k]: readonly [number, number] = [(i + 1) % 3, (i + 2) % 3];
    return addMotionKeyFractions(value, subtractMotionKeyFractions(multiplyMotionKeyFractions(direction[j]!, w[k]!), multiplyMotionKeyFractions(direction[k]!, w[j]!)));
  });
}

/**
 * Bound a root from above with 128 bits after the point. A last digit of binary64 on a radius would hide more
 * than what a slow approach moves in a hundred ticks.
 */
function rootAbove({ numerator, denominator }: IMotionKeyFraction): IMotionKeyFraction {
  return numerator === 0n ? MOTION_KEY_ZERO
    : makeMotionKeyFraction(integerSqrt((numerator * denominator) << 256n) + 1n, denominator << 128n);
}

function angleOf([x, y, z]: Float64Array): number {
  return Math.sqrt(x! * x! + y! * y! + z! * z!);
}

function dot(a: Vector, b: Vector): IMotionKeyFraction {
  return a.reduce((sum, value, i) => addMotionKeyFractions(sum, multiplyMotionKeyFractions(value, b[i]!)), MOTION_KEY_ZERO);
}

const ORIGIN = { x: 0, y: 0, z: 0 };

/** Share by which each sum of a few rounded numbers is widened. */
const SLACK: number = powerOfTwo(-40);

/** Share of the root that is taken, so that rounding the second does not pass it. */
const SHORT: number = 1 - powerOfTwo(-20);

/** How often a nearer second is asked. Each is at most a quarter as far as the one before. */
const LOOKS: number = 16;
