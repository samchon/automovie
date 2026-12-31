import type { IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";

import { bracketedRootSearch } from "../numeric-search/bracketedSearch/bracketedRootSearch";
import { axis } from "../rigid-transforms/transform";
import { prepareAxisAngle, rotateVector } from "../rotation/quaternion";
import { add, addScaled, cross, distance, dot, length, scale, subtract } from "../vectors/vector3";
import type { IStopAxis } from "./IStopAxis";
import { MissedPlane } from "./MissedPlane";
import { turnToPlane } from "./turnToPlane";

type Vector = IAutoMovieVector3;

interface IStep extends IStopAxis {
  readonly start: number;
  readonly rate: number;
}

/** First contact on a span of affine joint coordinates, measured from its start. */
export function firstPlaneContact(
  point: Vector, plane: IAutoMovieTransform, steps: readonly IStep[], extent: number,
): number | null {
  const normal: Vector = axis(plane, "y");
  const gap = (p: Vector): number => dot(normal, subtract(p, plane.translation));
  const base: IStep = steps.at(-1)!;
  if (steps.every((step) => !step.turns)) {
    let start: Vector = point;
    let rate: number = 0;
    for (const step of steps) {
      start = addScaled(start, step.direction, step.start);
      rate += dot(normal, step.direction) * step.rate;
    }
    const initial: number = gap(start);
    if (atPlane(start, initial)) return 0;
    if (!rate) return null;
    const t: number = -initial / rate;
    return t >= 0 && t <= extent && t !== Infinity ? t : null;
  }
  if (steps.every(({ turns, direction, origin }) =>
    turns && !length(cross(direction, base.direction)) &&
    !length(cross(subtract(origin, base.origin), base.direction)))) {
    let angle: number = 0;
    let turn: number = 0;
    for (const step of steps) {
      const sign: number = dot(step.direction, base.direction) < 0 ? -1 : 1;
      angle += sign * step.start;
      turn += sign * step.rate;
    }
    const arm: Vector = subtract(point, base.origin);
    const from: Vector = angle === 0 ? arm : rotateVector(prepareAxisAngle(base.direction)(angle), arm);
    try {
      const degrees: number = turnToPlane(
        base.origin, turn < 0 ? scale(base.direction, -1) : base.direction, from, plane,
      );
      if (degrees === 0) return 0;
      if (!turn) return null;
      const t: number = degrees / Math.abs(turn);
      return t <= extent ? t : null;
    } catch (error) {
      if (error instanceof MissedPlane) return null;
      throw error;
    }
  }
  if (extent === Infinity) extent = slideExtent();
  let start: Vector = point;
  let speed: number = 0;
  let acceleration: number = 0;
  let reach: number = 0;
  let previous: Vector = point;
  const chain = steps.map((step) => {
    const { origin, direction, rate } = step;
    const rotate = step.turns ? prepareAxisAngle(direction) : null;
    const place = (p: Vector, t: number): Vector => {
      const q: number = step.start + rate * t;
      if (q === 0) return p;
      return rotate ? add(origin, rotateVector(rotate(q), subtract(p, origin))) : addScaled(p, direction, q);
    };
    start = place(start, 0);
    if (step.turns) {
      reach += distance(previous, origin);
      previous = origin;
      const omega: number = Math.abs(rate) * (Math.PI / 180);
      // Differentiating R(t)p(t) twice gives R p'' + 2 R' p' + R'' p.
      acceleration += omega * (2 * speed + omega * reach);
      speed += omega * reach;
    } else {
      speed += Math.abs(rate);
      reach += Math.abs(step.start) + Math.abs(rate) * extent;
    }
    return place;
  });
  const initial: number = gap(start);
  if (atPlane(start, initial)) return 0;
  // The speed and acceleration bounds can overflow on an extreme gear ratio.
  if (acceleration === Infinity || speed === Infinity)
    throw new RangeError("A coupled turn requires a bounded travel");
  const read = (t: number): number => {
    let p: Vector = point;
    for (const move of chain) p = move(p, t);
    return gap(p);
  };
  // Bound subdivision even for an unresolved grazing contact. Allow a full
  // binary64 mantissa of refinements on each side of each quarter turn.
  let remaining: number = 2 * 53 * (1 + steps.reduce((n, step) =>
    step.turns ? n + Math.ceil(Math.abs(step.rate) * extent / 90) : n, 0));
  return first(0, initial, extent, read(extent));

  function atPlane(p: Vector, value: number): boolean {
    // Same transform and projection roundoff as the static slide.
    return Math.abs(value) <= 8 * Number.EPSILON * Math.max(
      Math.abs(p.x), Math.abs(p.y), Math.abs(p.z),
      Math.abs(plane.translation.x), Math.abs(plane.translation.y), Math.abs(plane.translation.z),
    );
  }

  /** Beyond this distance the outer slides outrun the entire rotating chain. */
  function slideExtent(): number {
    let previous: Vector = point;
    let radius: number = 0;
    let growth: number = 0;
    let drift: number = 0;
    let last: number = steps.length - 1;
    while (!steps[last]!.turns) --last;
    for (const [index, step] of steps.entries()) {
      if (step.turns) {
        radius += distance(previous, step.origin);
        previous = step.origin;
      } else {
        radius += Math.abs(step.start);
        if (index < last) growth += Math.abs(step.rate);
        else drift += dot(normal, step.direction) * step.rate;
      }
    }
    const rate: number = Math.abs(drift) - growth;
    const bound: number = rate > 0 ? (Math.abs(gap(previous)) + radius) / rate : Infinity;
    // Near-parallel travel can overflow the quotient.
    if (bound === Infinity) throw new RangeError("Cannot bound the coupled slide to its plane");
    return bound;
  }

  function first(lo: number, a: number, hi: number, b: number): number | null {
    if (--remaining < 0) throw new RangeError("First coupled contact remains undecided");
    const width: number = hi - lo;
    // The graph stays within M h²/8 of its chord. Equal signs alone miss
    // crossings in pairs and contacts at a stationary point.
    const error: number = acceleration * width * width / 8;
    const crosses: boolean = (a < 0) !== (b < 0);
    if (!crosses && Math.min(Math.abs(a), Math.abs(b)) > error) return null;
    const mid: number = lo + width / 2;
    if (mid === lo || mid === hi)
      return crosses || b === 0 ? (Math.abs(a) < Math.abs(b) ? lo : hi) : null;
    // A derivative differs from the chord slope by at most M h/2.
    if (Math.abs(b - a) > 4 * error) {
      if (b === 0) return hi;
      if (!crosses) return null;
      const result = bracketedRootSearch(
        (t) => t === lo ? a : t === hi ? b : read(t),
        lo, hi, Math.max(Number.MIN_VALUE, 2 * Number.EPSILON * hi),
      );
      if (result.success) return result.value;
      throw new RangeError("First coupled contact remains undecided");
    }
    const m: number = read(mid);
    return first(lo, a, mid, m) ?? first(mid, m, hi, b);
  }
}
