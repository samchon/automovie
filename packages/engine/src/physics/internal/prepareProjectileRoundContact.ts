import type {
  IAutoMovieProjectile,
  IAutoMovieProjectileFirstContact,
  IAutoMovieVector3,
} from "@automovie/interface";

import { MotionKeyFraction as F } from "../../math/internal/MotionKeyFraction";
import { solveUnitPolynomialRoots } from "../../math/internal/solveUnitPolynomialRoots";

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
): (round: prepareProjectileRoundContact.IProjectileContactRound) => number | undefined {
  const epoch: F.IMotionKeyFraction = F.from(span.start);
  const duration: F.IMotionKeyFraction = F.subtract(F.from(span.end), epoch);
  const velocity: ExactVector = vector(projectile.velocity);
  const halfAcceleration: ExactVector = scale(
    vector(projectile.gravity),
    F.make(1n, 2n),
  );
  const travel: QuadraticPath = [
    add(
      vector(projectile.origin),
      scale(add(velocity, scale(halfAcceleration, epoch)), epoch),
    ),
    scale(add(velocity, scale(halfAcceleration, F.scale(epoch, 2n))), duration),
    scale(halfAcceleration, F.multiply(duration, duration)),
  ];
  const extent: F.IMotionKeyFraction = F.from(radius);
  const tailAxis: ExactVector | undefined = tail === undefined
    ? undefined
    : vector(tail);
  return ({ a, b, radius }: prepareProjectileRoundContact.IProjectileContactRound): number | undefined => {
    const first: ExactVector = vector(a);
    const fixedAxis: ExactVector = subtract(vector(b), first);
    const combined: F.IMotionKeyFraction = F.add(extent, F.from(radius));
    const squaredRadius: F.IMotionKeyFraction = F.multiply(combined, combined);
    const relative: QuadraticPath = shift(travel, first);
    if (tailAxis === undefined)
      return capsule(relative, fixedAxis, squaredRadius);

    // Exchange the moving segment and fixed point in relative space when the
    // other shape is a sphere. The squared-feature equations are unchanged.
    if (fixedAxis.every((coordinate): boolean => coordinate.numerator === 0n))
      return capsule(
        [negate(relative[0]), negate(relative[1]), negate(relative[2])],
        tailAxis,
        squaredRadius,
      );
    return capsulePair(relative, fixedAxis, negate(tailAxis), squaredRadius);
  };

  function capsule(
    relative: QuadraticPath,
    axis: ExactVector,
    squaredRadius: F.IMotionKeyFraction,
  ): number | undefined {
    const aTime: number = firstRoot(squaredGap(relative, squaredRadius));
    if (aTime === span.start) return aTime;
    const squaredLength: F.IMotionKeyFraction = dot(axis, axis);
    if (squaredLength.numerator === 0n) return aTime;
    const bTime: number = firstRoot(
      squaredGap(shift(relative, axis), squaredRadius),
    );
    const earlier: number = Math.min(aTime, bTime);
    if (earlier === span.start) return earlier;
    return cylinder(relative, axis, squaredLength, squaredRadius, earlier);
  }

  function cylinder(
    relative: QuadraticPath,
    axis: ExactVector,
    squaredLength: F.IMotionKeyFraction,
    squaredRadius: F.IMotionKeyFraction,
    earlier: number,
  ): number | undefined {
    const along: Quadratic = project(relative, axis);
    function perpendicular(i: 0 | 1 | 2): ExactVector {
      return subtract(
        relative[i],
        scale(axis, F.divide(along[i], squaredLength)),
      );
    }
    return firstFeature(
      squaredGap(
        [perpendicular(0), perpendicular(1), perpendicular(2)],
        squaredRadius,
      ),
      [along],
      squaredLength,
      earlier,
    );
  }

  /**
   * Sweep the centre against the Minkowski parallelogram widened by both radii.
   * Its vertices and edges are the two capsule tips and shafts in relative
   * space. The face is the portion of the plane above the parallelogram.
   * See Eberly, Distance Between Point and Parallelogram, §2, and Intersection
   * of Moving Sphere and Triangle, §§2–5, for the feature decomposition.
   * https://www.geometrictools.com/Documentation/DistancePointParallelogram.pdf
   * https://www.geometrictools.com/Documentation/IntersectionMovingSphereTriangle.pdf
   */
  function capsulePair(
    relative: QuadraticPath,
    first: ExactVector,
    second: ExactVector,
    squaredRadius: F.IMotionKeyFraction,
  ): number | undefined {
    const normal: ExactVector = cross(first, second);
    const squaredArea: F.IMotionKeyFraction = dot(normal, normal);
    if (squaredArea.numerator === 0n)
      return dot(first, second).numerator < 0n
        ? capsule(
            shift(relative, second),
            subtract(first, second),
            squaredRadius,
          )
        : capsule(relative, add(first, second), squaredRadius);

    // An opening vertex hit already owns the first possible second.
    let earlier: number = firstRoot(squaredGap(relative, squaredRadius));
    if (earlier === span.start) return earlier;
    const atFirst: QuadraticPath = shift(relative, first);
    earlier = Math.min(earlier, firstRoot(squaredGap(atFirst, squaredRadius)));
    if (earlier === span.start) return earlier;
    const atSecond: QuadraticPath = shift(relative, second);
    earlier = Math.min(earlier, firstRoot(squaredGap(atSecond, squaredRadius)));
    if (earlier === span.start) return earlier;
    earlier = Math.min(
      earlier,
      firstRoot(squaredGap(shift(atFirst, second), squaredRadius)),
    );
    if (earlier === span.start) return earlier;

    const lengthFirst: F.IMotionKeyFraction = dot(first, first);
    const lengthSecond: F.IMotionKeyFraction = dot(second, second);
    const edges: readonly IRoundEdge[] = [
      { path: relative, axis: first, squaredLength: lengthFirst },
      { path: atSecond, axis: first, squaredLength: lengthFirst },
      { path: relative, axis: second, squaredLength: lengthSecond },
      { path: atFirst, axis: second, squaredLength: lengthSecond },
    ];
    for (const edge of edges) {
      const hit: number | undefined = cylinder(
        edge.path,
        edge.axis,
        edge.squaredLength,
        squaredRadius,
        earlier,
      );
      if (hit === undefined || hit === span.start) return hit;
      earlier = hit;
    }

    const height: Quadratic = project(relative, normal);
    const perpendicular: QuadraticPath = [
      scale(normal, F.divide(height[0], squaredArea)),
      scale(normal, F.divide(height[1], squaredArea)),
      scale(normal, F.divide(height[2], squaredArea)),
    ];
    return firstFeature(
      squaredGap(perpendicular, squaredRadius),
      [
        project(relative, cross(second, normal)),
        project(relative, cross(normal, first)),
      ],
      squaredArea,
      earlier,
    );
  }

  function firstFeature(
    gap: readonly F.IMotionKeyFraction[],
    coordinates: readonly Quadratic[],
    coordinateLimit: F.IMotionKeyFraction,
    earlier: number,
  ): number | undefined {
    const roots = solveUnitPolynomialRoots.encloseUnitPolynomialRoots(
      gap,
      span.start,
      span.end,
      epoch,
      duration,
    );
    if (
      roots.atStart <= 0 &&
      coordinates.every((coordinate) => inside(coordinate[0], coordinateLimit))
    )
      return span.start;
    for (const root of roots.interior) {
      if (root.end >= earlier) return earlier;
      const begin: F.IMotionKeyFraction = fraction(root.start);
      const end: F.IMotionKeyFraction = fraction(root.end);
      const projected: IProjectionHull[] = coordinates.map(
        (coordinate): IProjectionHull => quadraticHull(coordinate, begin, end),
      );
      if (
        projected.some(
          ({ low, high }) =>
            high.numerator < 0n || F.compare(low, coordinateLimit) > 0,
        )
      )
        continue;
      if (
        !projected.every(
          ({ low, high }) =>
            inside(low, coordinateLimit) && inside(high, coordinateLimit),
        )
      )
        return undefined;
      return root.end;
    }
    return roots.atEnd === 0 &&
      coordinates.every((coordinate) =>
        inside(evaluate(coordinate, F.one), coordinateLimit),
      )
      ? Math.min(earlier, span.end)
      : earlier;
  }

  function firstRoot(gap: readonly F.IMotionKeyFraction[]): number {
    // At the opening second the squared gap is its constant coefficient.
    if (gap[0]!.numerator <= 0n) return span.start;
    const roots = solveUnitPolynomialRoots.encloseUnitPolynomialRoots(
      gap,
      span.start,
      span.end,
      epoch,
      duration,
    );
    return roots.interior[0]?.end ?? (roots.atEnd === 0 ? span.end : Infinity);
  }

  function fraction(t: number): F.IMotionKeyFraction {
    return F.divide(F.subtract(F.from(t), epoch), duration);
  }
}

export namespace prepareProjectileRoundContact {
  /** The fixed centre segment and radius of a supported convex round shape. */
  export interface IProjectileContactRound {
    readonly a: IAutoMovieVector3;
    readonly b: IAutoMovieVector3;
    readonly radius: number;
  }
}
type ExactVector = readonly [F.IMotionKeyFraction, F.IMotionKeyFraction, F.IMotionKeyFraction];
type QuadraticPath = readonly [ExactVector, ExactVector, ExactVector];

type Quadratic = readonly [F.IMotionKeyFraction, F.IMotionKeyFraction, F.IMotionKeyFraction];

interface IRoundEdge {
  readonly path: QuadraticPath;
  readonly axis: ExactVector;
  readonly squaredLength: F.IMotionKeyFraction;
}

/** Express a quadratic path relative to a feature's origin. */
function shift(path: QuadraticPath, origin: ExactVector): QuadraticPath {
  return [subtract(path[0], origin), path[1], path[2]];
}

/** Read the unnormalized projection coefficients of a path. */
function project(path: QuadraticPath, axis: ExactVector): Quadratic {
  return [dot(path[0], axis), dot(path[1], axis), dot(path[2], axis)];
}

/** Write the squared separation minus radius squared in ascending powers. */
function squaredGap(path: QuadraticPath, radius: F.IMotionKeyFraction): readonly F.IMotionKeyFraction[] {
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
  readonly low: F.IMotionKeyFraction;
  readonly high: F.IMotionKeyFraction;
}

/** Bound feature coordinates across the isolated binary64 root enclosure. */
function quadraticHull(
  path: Quadratic,
  start: F.IMotionKeyFraction,
  end: F.IMotionKeyFraction,
): IProjectionHull {
  const a: F.IMotionKeyFraction = evaluate(path, start);
  const b: F.IMotionKeyFraction = evaluate(path, end);
  const slope: F.IMotionKeyFraction = F.add(
    path[1],
    F.scale(F.multiply(path[2], start), 2n),
  );
  const middle: F.IMotionKeyFraction = F.add(
    a,
    F.scale(F.multiply(slope, F.subtract(end, start)), 1n, 2n),
  );
  return {
    low: F.minimum(a, F.minimum(middle, b)),
    high: F.maximum(a, F.maximum(middle, b)),
  };
}

function evaluate(path: Quadratic, t: F.IMotionKeyFraction): F.IMotionKeyFraction {
  return F.add(path[0], F.multiply(t, F.add(path[1], F.multiply(t, path[2]))));
}

function inside(projection: F.IMotionKeyFraction, squaredLength: F.IMotionKeyFraction): boolean {
  return projection.numerator >= 0n && F.compare(projection, squaredLength) <= 0;
}

function vector(value: IAutoMovieVector3): ExactVector {
  return [F.from(value.x), F.from(value.y), F.from(value.z)];
}

function add(a: ExactVector, b: ExactVector): ExactVector {
  return [F.add(a[0], b[0]), F.add(a[1], b[1]), F.add(a[2], b[2])];
}

function subtract(a: ExactVector, b: ExactVector): ExactVector {
  return [
    F.subtract(a[0], b[0]),
    F.subtract(a[1], b[1]),
    F.subtract(a[2], b[2]),
  ];
}

function negate(a: ExactVector): ExactVector {
  return [F.scale(a[0], -1n), F.scale(a[1], -1n), F.scale(a[2], -1n)];
}

function scale(a: ExactVector, b: F.IMotionKeyFraction): ExactVector {
  return [F.multiply(a[0], b), F.multiply(a[1], b), F.multiply(a[2], b)];
}

function dot(a: ExactVector, b: ExactVector): F.IMotionKeyFraction {
  return F.add(
    F.add(F.multiply(a[0], b[0]), F.multiply(a[1], b[1])),
    F.multiply(a[2], b[2]),
  );
}

function cross(a: ExactVector, b: ExactVector): ExactVector {
  return [
    F.subtract(F.multiply(a[1], b[2]), F.multiply(a[2], b[1])),
    F.subtract(F.multiply(a[2], b[0]), F.multiply(a[0], b[2])),
    F.subtract(F.multiply(a[0], b[1]), F.multiply(a[1], b[0])),
  ];
}
