import type { IAutoMovieQuaternion } from "@automovie/interface";

import {
  MOTION_KEY_ONE,
  MOTION_KEY_ZERO,
  addMotionKeyFractions,
  compareMotionKeyFractions,
  multiplyMotionKeyFractions,
  subtractMotionKeyFractions,
  toMotionKeyFraction,
  type IMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import type { ISurfaceGapBody } from "../surface-gap/ISurfaceGapBody";
import type { ITraveller } from "./ITraveller";
import { placedHull } from "./placedHull";
import { rotateFractions } from "./rotateFractions";
import { squaredHullGap } from "./squaredHullGap";

/**
 * Refine the nearest squared distance on the prepared surface trees.
 * Origins and rotations place each solid's own axes. Core radii apply
 * after the search. A disc can be bounded from either side.
 */
export function squaredSurfaceGap(
  first: ITraveller.ISolid,
  originA: readonly IMotionKeyFraction[],
  rotationA: IAutoMovieQuaternion,
  second: ITraveller.ISolid,
  originB: readonly IMotionKeyFraction[],
  rotationB: IAutoMovieQuaternion,
  floors: readonly [number, number],
  rim?: Parameters<typeof placedHull>[3],
): IMotionKeyFraction | null {
  const a: ISurface = place(first, originA, rotationA, floors[0], rim);
  const b: ISurface = place(second, originB, rotationB, floors[1], rim);
  if (a.core && b.core) return squaredHullGap(a.core, b.core);
  let best: IMotionKeyFraction | null = null;
  let unresolved: boolean = false;
  visit(0, 0);
  return unresolved ? null : best;

  function visit(
    i: number,
    j: number,
    leftBounds?: readonly IMotionKeyFraction[],
    rightBounds?: readonly IMotionKeyFraction[],
    least?: IMotionKeyFraction,
  ): void {
    if (unresolved || best?.numerator === 0n) return;
    if (best !== null && least && compareMotionKeyFractions(least, best) >= 0) return;
    const fromA: number = a.core ? 0 : first.body.nodes[8 * i + 6]!;
    const countA: number = a.core ? 1 : first.body.nodes[8 * i + 7]!;
    const fromB: number = b.core ? 0 : second.body.nodes[8 * j + 6]!;
    const countB: number = b.core ? 1 : second.body.nodes[8 * j + 7]!;
    if (countA === 0 || countB === 0) {
      // Visit the more promising child before deciding whether its sibling
      // needs any triangles. Reuse the other node's transformed bounds.
      const splitA: boolean = countA === 0;
      const branch: ISurface = splitA ? a : b;
      const fixed: readonly IMotionKeyFraction[] = splitA ? rightBounds ?? b.bounds(j) : leftBounds ?? a.bounds(i);
      const one: number = splitA ? i + 1 : j + 1;
      const two: number = splitA ? fromA : fromB;
      const x: readonly IMotionKeyFraction[] = branch.bounds(one);
      const y: readonly IMotionKeyFraction[] = branch.bounds(two);
      const dx: IMotionKeyFraction = lowerBound(x, fixed);
      const dy: IMotionKeyFraction = lowerBound(y, fixed);
      const next = (child: number, bounds: readonly IMotionKeyFraction[], distance: IMotionKeyFraction): void => {
        if (splitA) visit(child, j, bounds, fixed, distance);
        else visit(i, child, fixed, bounds, distance);
      };
      if (compareMotionKeyFractions(dx, dy) <= 0) {
        next(one, x, dx);
        next(two, y, dy);
      } else {
        next(two, y, dy);
        next(one, x, dx);
      }
      return;

    }
    for (let x: number = fromA; x < fromA + countA; ++x) {
      const left: readonly IMotionKeyFraction[] = a.core ?? a.triangle(x);
      for (let y: number = fromB; y < fromB + countB; ++y) {
        const distance: IMotionKeyFraction | null = squaredHullGap(left, b.core ?? b.triangle(y));
        if (distance === null) {
          unresolved = true;
          return;
        }
        if (!best || compareMotionKeyFractions(distance, best) < 0) best = distance;
        if (distance.numerator === 0n) return;
      }
    }
  }
}

interface ISurface {
  readonly core: readonly IMotionKeyFraction[] | null;
  triangle(index: number): readonly IMotionKeyFraction[];
  bounds(node: number): readonly IMotionKeyFraction[];
}

/** Rotate a node's three coordinate intervals instead of all its corners. */
function place(
  solid: ITraveller.ISolid,
  origin: readonly IMotionKeyFraction[],
  rotation: IAutoMovieQuaternion,
  floor: number,
  rim: Parameters<typeof placedHull>[3],
): ISurface {
  const body: ISurfaceGapBody = solid.body;
  const values: Float64Array = body.corners;
  const core: readonly IMotionKeyFraction[] | null = placedHull(solid, rotation, origin, rim);
  let axes: readonly (readonly IMotionKeyFraction[])[] | undefined;
  let bounds: readonly IMotionKeyFraction[] | undefined;
  return {
    core,
    triangle: (index) => points(9 * index, 9 * (index + 1)),
    bounds(node) {
      if (core) {
        bounds ??= enclose(core);
        return bounds;
      }
      axes ??= [0, 1, 2].map((index) => rotateFractions(rotation,
        [0, 1, 2].map((axis) => axis === index ? MOTION_KEY_ONE : MOTION_KEY_ZERO), false));
      const result: IMotionKeyFraction[] = [...origin, ...origin];
      for (let i: number = 0; i < 3; ++i) {
        const min: number = body.nodes[8 * node + i]!;
        const low: IMotionKeyFraction = toMotionKeyFraction(i === 1 && min === body.floor ? floor : min);
        const high: IMotionKeyFraction = toMotionKeyFraction(body.nodes[8 * node + i + 3]!);
        for (let j: number = 0; j < 3; ++j) {
          const coefficient: IMotionKeyFraction = axes[i]![j]!;
          if (coefficient.numerator === 0n) continue;
          const positive: boolean = coefficient.numerator > 0n;
          result[j] = addMotionKeyFractions(result[j]!, multiplyMotionKeyFractions(coefficient, positive ? low : high));
          result[j + 3] = addMotionKeyFractions(result[j + 3]!, multiplyMotionKeyFractions(coefficient, positive ? high : low));
        }
      }
      return result;
    },
  };

  function points(begin: number, end: number): IMotionKeyFraction[] {
    const placed: IMotionKeyFraction[] = [];
    for (let i: number = begin; i < end; i += 3) {
      const y: number = values[i + 1]!;
      const point: readonly IMotionKeyFraction[] = rotateFractions(rotation,
        [toMotionKeyFraction(values[i]!), toMotionKeyFraction(y === body.floor ? floor : y), toMotionKeyFraction(values[i + 2]!)], false);
      for (let axis: number = 0; axis < 3; ++axis)
        placed.push(addMotionKeyFractions(origin[axis]!, point[axis]!));
    }
    return placed;
  }
}

function enclose(points: readonly IMotionKeyFraction[]): IMotionKeyFraction[] {
  const result: IMotionKeyFraction[] = [...points.slice(0, 3), ...points.slice(0, 3)];
  for (let i: number = 3; i < points.length; ++i) {
    const axis: number = i % 3;
    const value: IMotionKeyFraction = points[i]!;
    if (compareMotionKeyFractions(value, result[axis]!) < 0) result[axis] = value;
    if (compareMotionKeyFractions(value, result[axis + 3]!) > 0) result[axis + 3] = value;
  }
  return result;
}

/** Squared distance of two enclosing boxes, including touching boundaries. */
function lowerBound(
  a: readonly IMotionKeyFraction[],
  b: readonly IMotionKeyFraction[],
): IMotionKeyFraction {
  let bound: IMotionKeyFraction = MOTION_KEY_ZERO;
  for (let axis: number = 0; axis < 3; ++axis) {
    const distance: IMotionKeyFraction = compareMotionKeyFractions(a[axis]!, b[axis]!) > 0
      ? subtractMotionKeyFractions(a[axis]!, b[axis + 3]!) : subtractMotionKeyFractions(b[axis]!, a[axis + 3]!);
    if (distance.numerator <= 0n) continue;
    bound = addMotionKeyFractions(bound, multiplyMotionKeyFractions(distance, distance));
  }
  return bound;
}
