import type { IAutoMovieQuaternion } from "@automovie/interface";

import { adjacentFloat64 } from "../binary64/binary64Operations";
import {
  addMotionKeyFractions,
  compareMotionKeyFractions,
  multiplyMotionKeyFractions,
  subtractMotionKeyFractions,
  toMotionKeyFraction,
  type IMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import type { ISeparationCore } from "../shape-separation/ISeparationCore";
import type { ITraveller } from "./ITraveller";
import { arcError } from "./arcError";
import { linearCentre } from "./linearCentre";
import { placedHull } from "./placedHull";
import { rotateFractions } from "./rotateFractions";
import { solidFrame } from "./solidFrame";
import { squaredHullGap } from "./squaredHullGap";

/**
 * Certify a short span when the endpoint speed bounds overlap the margin.
 *
 * In the frame translating with the second origin, take the convex hull of
 * each core's two placements. The error of the chord of a turning point
 * of reach r over angle a is at most r a² / 8, from the second derivative.
 * A common translation contributes no deviation.
 */
export function clearSurfaceSpan(
  first: ITraveller,
  own: ITraveller.ISolid,
  second: ITraveller,
  other: ITraveller.ISolid,
  from: number,
  to: number,
  margin: number,
): boolean {
  const a: ISeparationCore | undefined = own.body.cores?.[0];
  const b: ISeparationCore | undefined = other.body.cores?.[0];
  if (own.body.floor !== null && other.body.floor !== null) return false;
  const dt: number = up(to - from);
  const posesA = [first.place(from).rotation, first.place(to).rotation] as const;
  const posesB = [second.place(from).rotation, second.place(to).rotation] as const;
  const errorA: number = deviation(first, own.reach, posesA);
  const errorB: number = deviation(second, other.reach, posesB);
  if (errorA === Infinity || errorB === Infinity) return false;
  const origin = { x: 0, y: 0, z: 0 };
  const x = linearCentre(first, origin, from, to)!;
  const y = linearCentre(second, origin, from, to)!;
  const left: IMotionKeyFraction[] = [];
  const right: IMotionKeyFraction[] = [];
  for (const side of [0, 1] as const) {
    const one = solidFrame(own, x[side], posesA[side]);
    const two = solidFrame(other, y[side], posesB[side]);
    append(left, own, one.rotation, one.origin.map((p, i) => subtractMotionKeyFractions(p, two.origin[i]!)));
    append(right, other, two.rotation, null);
  }
  const radii: IMotionKeyFraction = addMotionKeyFractions(toMotionKeyFraction(a?.radius ?? 0), toMotionKeyFraction(b?.radius ?? 0));
  const spread: IMotionKeyFraction = addMotionKeyFractions(toMotionKeyFraction(own.body.spread), toMotionKeyFraction(other.body.spread));
  const limit: IMotionKeyFraction = addMotionKeyFractions(addMotionKeyFractions(radii, spread),
    addMotionKeyFractions(toMotionKeyFraction(margin), addMotionKeyFractions(toMotionKeyFraction(errorA), toMotionKeyFraction(errorB))));
  if (own.body.floor !== null) return above(first, left, right, limit);
  if (other.body.floor !== null) return above(second, right, left, limit);
  const square: IMotionKeyFraction | null = squaredHullGap(left, right);
  if (square === null) return false;
  return compareMotionKeyFractions(square, multiplyMotionKeyFractions(limit, limit)) >= 0;

  /** A ground has no bottom. Only the plane above all its vertices separates it here. */
  function above(
    ground: ITraveller,
    base: readonly IMotionKeyFraction[],
    points: readonly IMotionKeyFraction[],
    required: IMotionKeyFraction,
  ): boolean {
    const rotation: IAutoMovieQuaternion = ground.place(from).rotation;
    if (rotation.x !== 0 || rotation.z !== 0 || ground.angularSpeed(from) !== 0) return false;
    let top: IMotionKeyFraction = base[1]!;
    for (let at: number = 4; at < base.length; at += 3)
      if (compareMotionKeyFractions(base[at]!, top) > 0) top = base[at]!;
    const bound: IMotionKeyFraction = addMotionKeyFractions(top, required);
    for (let at: number = 1; at < points.length; at += 3)
      if (compareMotionKeyFractions(points[at]!, bound) < 0) return false;
    return true;
  }

  function append(
    out: IMotionKeyFraction[],
    solid: ITraveller.ISolid,
    rotation: IAutoMovieQuaternion,
    shift: readonly IMotionKeyFraction[] | null,
  ): void {
    const core: readonly IMotionKeyFraction[] | null = placedHull(solid, rotation, shift);
    if (core !== null) {
      for (const value of core) out.push(value);
      return;
    }
    const vertices: Float64Array = solid.body.corners;
    for (let i: number = 0; i < vertices.length; i += 3) {
      const point: readonly IMotionKeyFraction[] = rotateFractions(rotation,
        [toMotionKeyFraction(vertices[i]!), toMotionKeyFraction(vertices[i + 1]!), toMotionKeyFraction(vertices[i + 2]!)], false);
      for (let axis: number = 0; axis < 3; ++axis)
        out.push(shift ? addMotionKeyFractions(shift[axis]!, point[axis]!) : point[axis]!);
    }
  }

  function deviation(
    traveller: ITraveller,
    reach: number,
    poses: readonly [IAutoMovieQuaternion, IAutoMovieQuaternion],
  ): number {
    const speed: number = traveller.angularSpeed(from);
    if (speed === 0 || reach === 0) return 0;
    const angle: number = up(speed * dt);
    const sampled: number = Math.max(arcError(poses[0], reach), arcError(poses[1], reach));
    return up(up(up(up(reach * angle) * angle) / 8) + sampled);
  }

  function up(value: number): number {
    return value >= Number.MAX_VALUE ? Infinity : adjacentFloat64(value, true);
  }
}
