import type { IAutoMovieVector3 } from "@automovie/interface";

import { appendGjkSimplex } from "../physical-shape/gjk/appendGjkSimplex";
import { createGjkSimplex } from "../physical-shape/gjk/createGjkSimplex";
import type { IGjkSimplex } from "../physical-shape/gjk/IGjkSimplex";
import { reduceGjkSimplex } from "../physical-shape/gjk/reduceGjkSimplex";
import { addScaled } from "../vectors/vector3/addScaled";
import { dot } from "../vectors/vector3/dot";
import { length } from "../vectors/vector3/length";
import { scale } from "../vectors/vector3/scale";
import { subtract } from "../vectors/vector3/subtract";

/**
 * How far a ray runs before it enters a convex set that is known by its support
 * points.
 *
 * Ported from `minkowski_ray_cast` of Parry `b3c3584ce9`
 * (`src/query/gjk/gjk.rs`, Apache-2.0) with its tolerances and its limit of
 * steps. The simplex is Core's, and the separation of the two witness points is
 * read as the point of the simplex nearest the ray's origin, which is their
 * difference.
 *
 * @param support The set's point farthest along a unit direction.
 * @param from The ray's start.
 * @param toward The ray's unit direction.
 * @returns The distance, or `null` when the ray misses the set.
 */
export function castModelSupport(
  support: (direction: IAutoMovieVector3) => IAutoMovieVector3,
  from: IAutoMovieVector3,
  toward: IAutoMovieVector3,
): number | null {
  const simplex: IGjkSimplex = createGjkSimplex();
  let origin: IAutoMovieVector3 = from;
  let reach: number = 0;
  // Finite, so that a share of it is less than itself.
  let bound: number = Number.MAX_VALUE;
  let last: boolean = false;
  append(support(scale(toward, -1)));
  let near: IAutoMovieVector3 = readPoint(simplex, 0);
  for (let step: number = 0; step < STEPS; ++step) {
    const before: number = bound;
    const distance: number = length(near);
    if (!(distance > TOLERANCE)) return reach;
    bound = distance;
    const direction: IAutoMovieVector3 = scale(near, -1 / distance);
    let point: IAutoMovieVector3;
    if (bound >= before) {
      // The bound no longer falls: the nearest point itself is the last one.
      last = true;
      if (reach > 0) return Math.max(reach, reach + dot(near, toward));
      point = addScaled(near, origin, 1);
    } else point = support(direction);

    // The set lies behind the plane through its support point.
    const pace: number = dot(direction, toward);
    const ahead: number =
      Math.abs(pace) <= Number.EPSILON
        ? -1
        : dot(direction, subtract(point, origin)) / pace;
    if (ahead >= 0) {
      if (pace < 0 && ahead > 0) {
        reach += ahead;
        origin = addScaled(origin, toward, ahead);
        bound = Number.MAX_VALUE;
        last = false;
        for (let i: number = 0; i < simplex.count; ++i) {
          simplex.points[3 * i]! -= toward.x * ahead;
          simplex.points[3 * i + 1]! -= toward.y * ahead;
          simplex.points[3 * i + 2]! -= toward.z * ahead;
        }
      }
    } else if (pace > TOLERANCE) return null;
    if (last) return null;

    const least: number = -dot(direction, subtract(point, origin));
    if (bound - least <= Math.sqrt(TOLERANCE) * bound) return null;
    append(point);
    if (!reduceGjkSimplex(simplex))
      return least >=
        TOLERANCE * Math.max(1, length(point), length(origin))
        ? null
        : reach;
    near = {
      x: simplex.closestX,
      y: simplex.closestY,
      z: simplex.closestZ,
    };
  }
  return null;

  function append(point: IAutoMovieVector3): void {
    const { x, y, z }: IAutoMovieVector3 = subtract(point, origin);
    appendGjkSimplex(simplex, x, y, z, undefined);
  }
}

/** `eps_tol` of the source: ten times the arithmetic's own step. */
const TOLERANCE: number = 10 * Number.EPSILON;

/** The source's limit of steps. */
const STEPS: number = 100;

function readPoint({ points }: IGjkSimplex, i: number): IAutoMovieVector3 {
  return {
    x: points[3 * i]!,
    y: points[3 * i + 1]!,
    z: points[3 * i + 2]!,
  };
}
