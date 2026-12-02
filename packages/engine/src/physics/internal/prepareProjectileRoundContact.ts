import type {
  IAutoMovieProjectile,
  IAutoMovieProjectileFirstContact,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  MotionKeyFraction as F,
  type IMotionKeyFraction as Fraction,
} from "../../math/internal/motionKeyFraction";
import { encloseUnitPolynomialRoots } from "../../math/internal/solveUnitPolynomialRoots";

/** The fixed centre segment and radius of a supported convex round shape. */
export interface IProjectileContactRound {
  readonly a: IAutoMovieVector3;
  readonly b: IAutoMovieVector3;
  readonly radius: number;
}

type ExactVector = readonly [Fraction, Fraction, Fraction];
type QuadraticPath = readonly [ExactVector, ExactVector, ExactVector];

/**
 * Bind a constant-acceleration point path for sphere and capsule contact.
 *
 * The capsule contains both endpoint balls and the finite cylinder between
 * their bases. Intersect each squared gap with the quadratic centre path.
 * The sphere equation compares squared centre separation with the sum of
 * radii squared. The cylinder uses the same equation after orthogonally
 * projecting to its axis, as in Eberly, Game Engine Design, §2.14. The shared
 * FCL polynomial solver encloses the first quartic root on the seconds grid.
 * Bullet d3afe76132fc, btContinuousConvexCollision.cpp, gives the adjacent
 * conservative advancement case for pairs without these fixed features.
 *
 * Infinity proves that no contact occurred; undefined leaves unsupported
 * pairs or an unresolved axial seam to the caller's existing sweep.
 */
export function prepareProjectileRoundContact(
  projectile: IAutoMovieProjectile,
  span: IAutoMovieProjectileFirstContact.ISpan,
  radius: number,
  tail: IAutoMovieVector3 | undefined,
): (round: IProjectileContactRound) => number | undefined {
  const epoch: Fraction = F.from(span.start);
  const duration: Fraction = F.subtract(F.from(span.end), epoch);
  const velocity: ExactVector = vector(projectile.velocity);
  const halfAcceleration: ExactVector = scale(vector(projectile.gravity), F.make(1n, 2n));
  const travel: QuadraticPath = [
    add(vector(projectile.origin), scale(add(velocity, scale(halfAcceleration, epoch)), epoch)),
    scale(add(velocity, scale(halfAcceleration, F.scale(epoch, 2n))), duration),
    scale(halfAcceleration, F.multiply(duration, duration)),
  ];
  const extent: Fraction = F.from(radius);
  const tailAxis: ExactVector | undefined = tail === undefined ? undefined : vector(tail);
  return ({ a, b, radius }: IProjectileContactRound): number | undefined => {
    const first: ExactVector = vector(a);
    const fixedAxis: ExactVector = subtract(vector(b), first);
    if (tailAxis !== undefined && dot(fixedAxis, fixedAxis).numerator !== 0n)
      return undefined;

    // Exchange the moving segment and fixed point in relative space when the
    // projectile is the capsule. The squared-feature equations are unchanged.
    const relative: QuadraticPath = tailAxis === undefined
      ? [subtract(travel[0], first), travel[1], travel[2]]
      : [subtract(first, travel[0]), negate(travel[1]), negate(travel[2])];
    const axis: ExactVector = tailAxis ?? fixedAxis;
    const squaredLength: Fraction = dot(axis, axis);
    const combined: Fraction = F.add(extent, F.from(radius));
    const squaredRadius: Fraction = F.multiply(combined, combined);
    const aTime: number = firstRoot(squaredGap(relative, squaredRadius));
    if (squaredLength.numerator === 0n || aTime === span.start) return aTime;
    const bTime: number = firstRoot(squaredGap(
      [subtract(relative[0], axis), relative[1], relative[2]],
      squaredRadius,
    ));
    const earlier: number = Math.min(aTime, bTime);
    if (earlier === span.start) return earlier;

    const along: readonly [Fraction, Fraction, Fraction] = [
      dot(relative[0], axis), dot(relative[1], axis), dot(relative[2], axis),
    ];
    function perpendicular(i: 0 | 1 | 2): ExactVector {
      return subtract(relative[i], scale(axis, F.divide(along[i], squaredLength)));
    }
    const cylinder: readonly Fraction[] = squaredGap(
      [perpendicular(0), perpendicular(1), perpendicular(2)],
      squaredRadius,
    );
    const roots = encloseUnitPolynomialRoots(cylinder, span.start, span.end, epoch, duration);
    if (roots.atStart <= 0 && inside(along[0]!, squaredLength)) return span.start;
    for (const root of roots.interior) {
      if (root.end >= earlier) return earlier;
      const projected = quadraticHull(along, fraction(root.start), fraction(root.end));
      if (projected.high.numerator < 0n || F.compare(projected.low, squaredLength) > 0)
        continue;
      if (!inside(projected.low, squaredLength) || !inside(projected.high, squaredLength))
        return undefined;
      return root.end;
    }
    return roots.atEnd === 0 && inside(evaluate(along, F.one), squaredLength)
      ? Math.min(earlier, span.end)
      : earlier;
  };

  function firstRoot(gap: readonly Fraction[]): number {
    const roots = encloseUnitPolynomialRoots(gap, span.start, span.end, epoch, duration);
    if (roots.atStart <= 0) return span.start;
    return roots.interior[0]?.end ?? (roots.atEnd === 0 ? span.end : Infinity);
  }

  function fraction(t: number): Fraction {
    return F.divide(F.subtract(F.from(t), epoch), duration);
  }
}

/** Write the squared separation minus radius squared in ascending powers. */
function squaredGap(path: QuadraticPath, radius: Fraction): readonly Fraction[] {
  const [p, v, a]: QuadraticPath = path;
  return [
    F.subtract(dot(p, p), radius),
    F.scale(dot(p, v), 2n),
    F.add(dot(v, v), F.scale(dot(p, a), 2n)),
    F.scale(dot(v, a), 2n),
    dot(a, a),
  ];
}

interface IProjectionHull {
  readonly low: Fraction;
  readonly high: Fraction;
}

/** Bound feature coordinates across the isolated binary64 root enclosure. */
function quadraticHull(
  path: readonly [Fraction, Fraction, Fraction],
  start: Fraction,
  end: Fraction,
): IProjectionHull {
  const a: Fraction = evaluate(path, start);
  const b: Fraction = evaluate(path, end);
  const slope: Fraction = F.add(path[1], F.scale(F.multiply(path[2], start), 2n));
  const middle: Fraction = F.add(a, F.scale(F.multiply(slope, F.subtract(end, start)), 1n, 2n));
  return { low: F.minimum(a, F.minimum(middle, b)), high: F.maximum(a, F.maximum(middle, b)) };
}

function evaluate(path: readonly [Fraction, Fraction, Fraction], t: Fraction): Fraction {
  return F.add(path[0], F.multiply(t, F.add(path[1], F.multiply(t, path[2]))));
}

function inside(projection: Fraction, squaredLength: Fraction): boolean {
  return projection.numerator >= 0n && F.compare(projection, squaredLength) <= 0;
}

function vector(value: IAutoMovieVector3): ExactVector {
  return [F.from(value.x), F.from(value.y), F.from(value.z)];
}

function add(a: ExactVector, b: ExactVector): ExactVector {
  return [F.add(a[0], b[0]), F.add(a[1], b[1]), F.add(a[2], b[2])];
}

function subtract(a: ExactVector, b: ExactVector): ExactVector {
  return [F.subtract(a[0], b[0]), F.subtract(a[1], b[1]), F.subtract(a[2], b[2])];
}

function negate(a: ExactVector): ExactVector {
  return [F.scale(a[0], -1n), F.scale(a[1], -1n), F.scale(a[2], -1n)];
}

function scale(a: ExactVector, b: Fraction): ExactVector {
  return [F.multiply(a[0], b), F.multiply(a[1], b), F.multiply(a[2], b)];
}

function dot(a: ExactVector, b: ExactVector): Fraction {
  return F.add(F.add(F.multiply(a[0], b[0]), F.multiply(a[1], b[1])), F.multiply(a[2], b[2]));
}
