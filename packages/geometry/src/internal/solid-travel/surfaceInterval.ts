import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { adjacentFloat64 } from "../binary64/binary64Operations";
import { representableBinary64 } from "../binary64/representableBinary64";
import {
  addMotionKeyFractions,
  compareMotionKeyFractions,
  multiplyMotionKeyFractions,
  roundMotionKeyFraction,
  scaleMotionKeyFraction,
  subtractMotionKeyFractions,
  toMotionKeyFraction,
  type IMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import type { ISeparationCore } from "../shape-separation/ISeparationCore";
import type { ISurfaceGap } from "../surface-gap/ISurfaceGap";
import type { ISurfaceGapWorkspace } from "../surface-gap/ISurfaceGapWorkspace";
import { readSurfaceGap } from "../surface-gap/readSurfaceGap";
import { relatePlaced } from "../surface-gap/relatePlaced";
import { sinkSurfaceFloors } from "../surface-gap/sinkSurfaceFloors";
import type { ITraveller } from "./ITraveller";
import { arcError } from "./arcError";
import { enclosesTraveller } from "./enclosesTraveller";
import { linearCentre } from "./linearCentre";
import { pointGap } from "./pointGap";
import { roundedSphereGap } from "./roundedSphereGap";
import { solidFrame } from "./solidFrame";
import { squaredSurfaceGap } from "./squaredSurfaceGap";

/**
 * Enclose one surface reading. A strict upper bound supplies a witness.
 * The lower bound alone can only authorize a step. A gap that rounds to
 * the margin itself is told apart from one that cannot be read.
 */
export function surfaceInterval(
  first: ITraveller,
  own: ITraveller.ISolid,
  second: ITraveller,
  other: ITraveller.ISolid,
  time: number,
  margin: number,
  work: ISurfaceGapWorkspace,
  out: ISurfaceGap,
): readonly [lower: number, witness: number | null, isMargin?: boolean] {
  const a: IAutoMovieRigidTransform = first.place(time);
  const b: IAutoMovieRigidTransform = second.place(time);
  const leftError: number = arcError(a.rotation, own.reach);
  const rightError: number = arcError(b.rotation, other.reach);
  if (leftError === Infinity || rightError === Infinity) return [-Infinity, null];
  const turn = addMotionKeyFractions(toMotionKeyFraction(leftError), toMotionKeyFraction(rightError));
  const threshold: IMotionKeyFraction = toMotionKeyFraction(margin);
  const point: ReturnType<typeof pointGap> = pointGap(first, own, a, second, other, b, time, margin);
  if (point !== null) return bounds(point[0], point[1]);
  const left: ISeparationCore | undefined = own.body.cores?.[0];
  const right: ISeparationCore | undefined = other.body.cores?.[0];
  const surface: boolean = left === undefined || right === undefined;
  const origin = { x: 0, y: 0, z: 0 };
  const one = solidFrame(own, linearCentre(first, origin, time, time)![0], a.rotation);
  const two = solidFrame(other, linearCentre(second, origin, time, time)![0], b.rotation);
  const walls: boolean = own.body.floor !== null || other.body.floor !== null;
  const disc: boolean = own.source.kind === "cylinder" || other.source.kind === "cylinder";
  if (walls || disc) {
    if (!readDepth()) return [-Infinity, null];
    // The exit search restores placed, but its last trial may have left
    // the relative frame and the bottoms of the walls at the exit.
    if (walls && !out.least) {
      relatePlaced(work.placed, work.relative);
      sinkSurfaceFloors(own.body, other.body, work);
    }
  }
  const measure = (inner: boolean): IMotionKeyFraction | null => squaredSurfaceGap(
    own, one.origin, one.rotation, other, two.origin, two.rotation,
    work.floors, disc ? { direction: out.normal, inner } : undefined,
  );
  const square: IMotionKeyFraction | null = measure(false);
  if (square === null) return [-Infinity, null];
  const radii: IMotionKeyFraction = addMotionKeyFractions(toMotionKeyFraction(left?.radius ?? 0), toMotionKeyFraction(right?.radius ?? 0));
  const spread: IMotionKeyFraction = addMotionKeyFractions(toMotionKeyFraction(own.body.spread), toMotionKeyFraction(other.body.spread));
  const error: IMotionKeyFraction = addMotionKeyFractions(spread, turn);
  const inside = surface && (
    enclosesTraveller(own.body, one.origin, one.rotation, other.body, two.origin, two.rotation) ||
    enclosesTraveller(other.body, two.origin, two.rotation, own.body, one.origin, one.rotation));
  if (inside || (!disc && square.numerator === 0n)) {
    // Intersection gives an upper bound of zero for the proxy. Read the
    // signed depth for delivery only after accounting for both errors.
    if (compareMotionKeyFractions(error, threshold) >= 0) return [-Infinity, null];
    if (!walls && !disc && !readDepth()) return [-Infinity, null];
    return [-Infinity, out.distance > -Infinity && out.distance <= 0 ? out.distance : null];
  }
  const limit: IMotionKeyFraction = addMotionKeyFractions(radii, threshold);
  if (spread.numerator === 0n && !disc)
    return bounds(roundedSphereGap(square, radii), compareMotionKeyFractions(square, multiplyMotionKeyFractions(limit, limit)));
  // The polygon enclosing a disc can only reduce the distance. A proxy
  // surface can lie on either side of the actual one.
  const clear: IMotionKeyFraction = addMotionKeyFractions(addMotionKeyFractions(limit, spread), turn);
  if (compareMotionKeyFractions(square, multiplyMotionKeyFractions(clear, clear)) >= 0)
    return bounds(roundedSphereGap(square, addMotionKeyFractions(radii, spread)), 1);
  // Any intersection with the inscribed hull is also an intersection
  // with the disc. A miss of this hull alone proves nothing.
  const upper = disc ? measure(true) : square;
  if (upper === null) return [-Infinity, null];
  if (disc && spread.numerator === 0n && square.numerator > 0n) {
    const lowerGap = roundedSphereGap(square, radii);
    const upperGap = roundedSphereGap(upper, radii);
    if (Object.is(lowerGap, upperGap) && compareMotionKeyFractions(upper, multiplyMotionKeyFractions(limit, limit)) < 0)
      return bounds(upperGap, -1);
  }
  const hit: IMotionKeyFraction = subtractMotionKeyFractions(limit, error);
  if (hit.numerator <= 0n || compareMotionKeyFractions(upper, multiplyMotionKeyFractions(hit, hit)) >= 0)
    return [-Infinity, null];
  if (!walls && !disc && !readDepth()) return [-Infinity, null];
  return [-Infinity, out.distance > -Infinity && out.distance < margin ? out.distance : null];

  function readDepth(): boolean {
    const delta: number[] = two.origin.map((value, i) => roundMotionKeyFraction(subtractMotionKeyFractions(value, one.origin[i]!)));
    if (!delta.every(representableBinary64)) return false;
    if (
      !readSurfaceGap(own.body, { position: origin, rotation: one.rotation }, other.body, {
        position: { x: delta[0]!, y: delta[1]!, z: delta[2]! }, rotation: two.rotation,
      }, Infinity, work, out)
    )
      return false;
    // Detects arithmetic overflow in the approximate separation normal or depth.
    return [out.normal.x, out.normal.y, out.normal.z].every(representableBinary64) &&
      representableBinary64(out.distance);
  }

  function bounds(gap: number, sign: number): ReturnType<typeof surfaceInterval> {
    if (turn.numerator !== 0n) {
      // The rounded gap lies within half a step of the proxy. Keep
      // that half step exact when the next value is the margin.
      if (!representableBinary64(gap) || gap === margin || Math.abs(gap) === Number.MAX_VALUE)
        return [-Infinity, null, gap === margin];
      const side = toMotionKeyFraction(adjacentFloat64(gap, gap < margin));
      const middle = scaleMotionKeyFraction(addMotionKeyFractions(toMotionKeyFraction(gap), side), 1n, 2n);
      if (gap < margin)
        return [-Infinity, compareMotionKeyFractions(addMotionKeyFractions(middle, turn), threshold) < 0 ? gap : null];
      return [roundMotionKeyFraction(subtractMotionKeyFractions(middle, turn), -1), null];
    }
    if (sign < 0) return [-Infinity, gap > -Infinity && gap < margin ? gap : null, gap === margin];
    if (gap === Infinity) return [Number.MAX_VALUE, null];
    return [gap > margin ? adjacentFloat64(gap, false) : margin, null];
  }
}
