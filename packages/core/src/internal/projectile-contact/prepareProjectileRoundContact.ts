import type {
  IAutoMovieProjectile,
  IAutoMovieProjectileFirstContact,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  MOTION_KEY_ONE,
  addMotionKeyFractions,
  compareMotionKeyFractions,
  divideMotionKeyFractions,
  makeMotionKeyFraction,
  multiplyMotionKeyFractions,
  scaleMotionKeyFraction,
  subtractMotionKeyFractions,
  toMotionKeyFraction,
  type IMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import { encloseUnitPolynomialRoots } from "../exact-polynomials/solveUnitPolynomialRoots";
import type { IProjectileContactRound } from "./IProjectileContactRound";
import type { IProjectileRoundContactProjectionHull } from "./IProjectileRoundContactProjectionHull";
import type { IProjectileRoundContactRoundEdge } from "./IProjectileRoundContactRoundEdge";
import type { ProjectileRoundContactExactVector } from "./ProjectileRoundContactExactVector";
import type { ProjectileRoundContactQuadratic } from "./ProjectileRoundContactQuadratic";
import type { ProjectileRoundContactQuadraticPath } from "./ProjectileRoundContactQuadraticPath";
import { addProjectileRoundContact } from "./addProjectileRoundContact";
import { crossProjectileRoundContact } from "./crossProjectileRoundContact";
import { dotProjectileRoundContact } from "./dotProjectileRoundContact";
import { evaluateProjectileRoundContact } from "./evaluateProjectileRoundContact";
import { insideProjectileRoundContact } from "./insideProjectileRoundContact";
import { negateProjectileRoundContact } from "./negateProjectileRoundContact";
import { projectProjectileRoundContact } from "./projectProjectileRoundContact";
import { quadraticProjectileRoundContactHull } from "./quadraticProjectileRoundContactHull";
import { scaleProjectileRoundContact } from "./scaleProjectileRoundContact";
import { shiftProjectileRoundContact } from "./shiftProjectileRoundContact";
import { squaredProjectileRoundContactGap } from "./squaredProjectileRoundContactGap";
import { subtractProjectileRoundContact } from "./subtractProjectileRoundContact";
import { vectorProjectileRoundContact } from "./vectorProjectileRoundContact";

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
  const epoch: IMotionKeyFraction = toMotionKeyFraction(span.start);
  const duration: IMotionKeyFraction = subtractMotionKeyFractions(
    toMotionKeyFraction(span.end),
    epoch,
  );
  const velocity: ProjectileRoundContactExactVector = vectorProjectileRoundContact(
    projectile.velocity,
  );
  const halfAcceleration: ProjectileRoundContactExactVector = scaleProjectileRoundContact(
    vectorProjectileRoundContact(projectile.gravity),
    makeMotionKeyFraction(1n, 2n),
  );
  const travel: ProjectileRoundContactQuadraticPath = [
    addProjectileRoundContact(
      vectorProjectileRoundContact(projectile.origin),
      scaleProjectileRoundContact(
        addProjectileRoundContact(
          velocity,
          scaleProjectileRoundContact(halfAcceleration, epoch),
        ),
        epoch,
      ),
    ),
    scaleProjectileRoundContact(
      addProjectileRoundContact(
        velocity,
        scaleProjectileRoundContact(
          halfAcceleration,
          scaleMotionKeyFraction(epoch, 2n),
        ),
      ),
      duration,
    ),
    scaleProjectileRoundContact(
      halfAcceleration,
      multiplyMotionKeyFractions(duration, duration),
    ),
  ];
  const extent: IMotionKeyFraction = toMotionKeyFraction(radius);
  const tailAxis: ProjectileRoundContactExactVector | undefined = tail === undefined
    ? undefined
    : vectorProjectileRoundContact(tail);
  return ({ a, b, radius }: IProjectileContactRound): number | undefined => {
    const first: ProjectileRoundContactExactVector = vectorProjectileRoundContact(
      a,
    );
    const fixedAxis: ProjectileRoundContactExactVector = subtractProjectileRoundContact(
      vectorProjectileRoundContact(b),
      first,
    );
    const combined: IMotionKeyFraction = addMotionKeyFractions(
      extent,
      toMotionKeyFraction(radius),
    );
    const squaredRadius: IMotionKeyFraction = multiplyMotionKeyFractions(
      combined,
      combined,
    );
    const relative: ProjectileRoundContactQuadraticPath = shiftProjectileRoundContact(
      travel,
      first,
    );
    if (tailAxis === undefined)
      return capsule(relative, fixedAxis, squaredRadius);

    // Exchange the moving segment and fixed point in relative space when the
    // other shape is a sphere. The squared-feature equations are unchanged.
    if (fixedAxis.every((coordinate): boolean => coordinate.numerator === 0n))
      return capsule(
        [negateProjectileRoundContact(relative[0]), negateProjectileRoundContact(relative[1]), negateProjectileRoundContact(relative[2])],
        tailAxis,
        squaredRadius,
      );
    return capsulePair(
      relative,
      fixedAxis,
      negateProjectileRoundContact(tailAxis),
      squaredRadius,
    );
  };

  function capsule(
    relative: ProjectileRoundContactQuadraticPath,
    axis: ProjectileRoundContactExactVector,
    squaredRadius: IMotionKeyFraction,
  ): number | undefined {
    const aTime: number = firstRoot(
      squaredProjectileRoundContactGap(relative, squaredRadius),
    );
    if (aTime === span.start) return aTime;
    const squaredLength: IMotionKeyFraction = dotProjectileRoundContact(
      axis,
      axis,
    );
    if (squaredLength.numerator === 0n) return aTime;
    const bTime: number = firstRoot(
      squaredProjectileRoundContactGap(
        shiftProjectileRoundContact(relative, axis),
        squaredRadius,
      ),
    );
    const earlier: number = Math.min(aTime, bTime);
    if (earlier === span.start) return earlier;
    return cylinder(relative, axis, squaredLength, squaredRadius, earlier);
  }

  function cylinder(
    relative: ProjectileRoundContactQuadraticPath,
    axis: ProjectileRoundContactExactVector,
    squaredLength: IMotionKeyFraction,
    squaredRadius: IMotionKeyFraction,
    earlier: number,
  ): number | undefined {
    const along: ProjectileRoundContactQuadratic = projectProjectileRoundContact(
      relative,
      axis,
    );
    function perpendicular(i: 0 | 1 | 2): ProjectileRoundContactExactVector {
      return subtractProjectileRoundContact(
        relative[i],
        scaleProjectileRoundContact(
          axis,
          divideMotionKeyFractions(along[i], squaredLength),
        ),
      );
    }
    return firstFeature(
      squaredProjectileRoundContactGap(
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
    relative: ProjectileRoundContactQuadraticPath,
    first: ProjectileRoundContactExactVector,
    second: ProjectileRoundContactExactVector,
    squaredRadius: IMotionKeyFraction,
  ): number | undefined {
    const normal: ProjectileRoundContactExactVector = crossProjectileRoundContact(
      first,
      second,
    );
    const squaredArea: IMotionKeyFraction = dotProjectileRoundContact(
      normal,
      normal,
    );
    if (squaredArea.numerator === 0n)
      return dotProjectileRoundContact(first, second).numerator < 0n
        ? capsule(
            shiftProjectileRoundContact(relative, second),
            subtractProjectileRoundContact(first, second),
            squaredRadius,
          )
        : capsule(relative, addProjectileRoundContact(first, second), squaredRadius);

    // An opening vertex hit already owns the first possible second.
    let earlier: number = firstRoot(
      squaredProjectileRoundContactGap(relative, squaredRadius),
    );
    if (earlier === span.start) return earlier;
    const atFirst: ProjectileRoundContactQuadraticPath = shiftProjectileRoundContact(
      relative,
      first,
    );
    earlier =
      Math.min(earlier, firstRoot(squaredProjectileRoundContactGap(atFirst, squaredRadius)));
    if (earlier === span.start) return earlier;
    const atSecond: ProjectileRoundContactQuadraticPath = shiftProjectileRoundContact(
      relative,
      second,
    );
    earlier =
      Math.min(earlier, firstRoot(squaredProjectileRoundContactGap(atSecond, squaredRadius)));
    if (earlier === span.start) return earlier;
    earlier = Math.min(
      earlier,
      firstRoot(squaredProjectileRoundContactGap(shiftProjectileRoundContact(atFirst, second), squaredRadius)),
    );
    if (earlier === span.start) return earlier;

    const lengthFirst: IMotionKeyFraction = dotProjectileRoundContact(
      first,
      first,
    );
    const lengthSecond: IMotionKeyFraction = dotProjectileRoundContact(
      second,
      second,
    );
    const edges: readonly IProjectileRoundContactRoundEdge[] = [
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

    const height: ProjectileRoundContactQuadratic = projectProjectileRoundContact(
      relative,
      normal,
    );
    const perpendicular: ProjectileRoundContactQuadraticPath = [
      scaleProjectileRoundContact(
        normal,
        divideMotionKeyFractions(height[0], squaredArea),
      ),
      scaleProjectileRoundContact(
        normal,
        divideMotionKeyFractions(height[1], squaredArea),
      ),
      scaleProjectileRoundContact(
        normal,
        divideMotionKeyFractions(height[2], squaredArea),
      ),
    ];
    return firstFeature(
      squaredProjectileRoundContactGap(perpendicular, squaredRadius),
      [
        projectProjectileRoundContact(
          relative,
          crossProjectileRoundContact(second, normal),
        ),
        projectProjectileRoundContact(
          relative,
          crossProjectileRoundContact(normal, first),
        ),
      ],
      squaredArea,
      earlier,
    );
  }

  function firstFeature(
    gap: readonly IMotionKeyFraction[],
    coordinates: readonly ProjectileRoundContactQuadratic[],
    coordinateLimit: IMotionKeyFraction,
    earlier: number,
  ): number | undefined {
    const roots = encloseUnitPolynomialRoots(
      gap,
      span.start,
      span.end,
      epoch,
      duration,
    );
    if (
      roots.atStart <= 0 &&
      coordinates.every((coordinate) => insideProjectileRoundContact(coordinate[0], coordinateLimit))
    )
      return span.start;
    for (const root of roots.interior) {
      if (root.end >= earlier) return earlier;
      const begin: IMotionKeyFraction = fraction(root.start);
      const end: IMotionKeyFraction = fraction(root.end);
      const projected: IProjectileRoundContactProjectionHull[] = coordinates.map(
        (coordinate): IProjectileRoundContactProjectionHull =>
          quadraticProjectileRoundContactHull(coordinate, begin, end),
      );
      if (
        projected.some(
          ({ low, high }) =>
            high.numerator < 0n || compareMotionKeyFractions(low, coordinateLimit) > 0,
        )
      )
        continue;
      if (
        !projected.every(
          ({ low, high }) =>
            insideProjectileRoundContact(low, coordinateLimit) && insideProjectileRoundContact(high, coordinateLimit),
        )
      )
        return undefined;
      return root.end;
    }
    return roots.atEnd === 0 &&
      coordinates.every((coordinate) =>
        insideProjectileRoundContact(evaluateProjectileRoundContact(coordinate, MOTION_KEY_ONE), coordinateLimit),
      )
      ? Math.min(earlier, span.end)
      : earlier;
  }

  function firstRoot(gap: readonly IMotionKeyFraction[]): number {
    // At the opening second the squared gap is its constant coefficient.
    if (gap[0]!.numerator <= 0n) return span.start;
    const roots = encloseUnitPolynomialRoots(
      gap,
      span.start,
      span.end,
      epoch,
      duration,
    );
    return roots.interior[0]?.end ?? (roots.atEnd === 0 ? span.end : Infinity);
  }

  function fraction(t: number): IMotionKeyFraction {
    return divideMotionKeyFractions(
      subtractMotionKeyFractions(toMotionKeyFraction(t), epoch),
      duration,
    );
  }
}
