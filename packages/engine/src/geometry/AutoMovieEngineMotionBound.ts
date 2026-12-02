import type {
  IAutoMovieMotionInterval,
  IAutoMovieMotionLinearSpeedBound,
  IAutoMovieMotionPreparationSuccess,
  IAutoMoviePhysicalShape,
  IAutoMovieResolveContactEvents,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  MotionKeyFraction,
  type IMotionKeyFraction,
} from "../math/internal/motionKeyFraction";
import type { IAutoMovieEngineRefusal } from "../motion/IAutoMovieEngineRefusal";
import { prepareMotionTravel } from "./internal/prepareMotionTravel";
import { prepareSphereImpact } from "./internal/prepareSphereImpact";

/**
 * Travel bounds for motion curves and continuous sphere contact queries.
 *
 * Conservative advancement uses a lower separation bound and an upper
 * material travel bound. The point-time query and occurrence proof determine
 * when that advancement has reached a physical contact.
 */
export namespace AutoMovieEngineMotionBound {
  /** A material speed certificate prepared over adjacent spans. */
  export interface IPrepared {
    readonly interval: IAutoMovieMotionInterval;

    /** Binds one requested window against this certificate's coverage. */
    prepareWindow(
      interval: IAutoMovieMotionInterval,
    ):
      | IAutoMovieMotionPreparationSuccess<IWindow>
      | IAutoMovieEngineRefusal<"coverage">;
  }

  /** Travel operations on a closed covered window. */
  export interface IWindow {
    readonly interval: IAutoMovieMotionInterval;
    /** Maximum material speed on this window, metres per second. */
    readonly speed: number;
    /** Upper travel in metres over an ordered subspan within this window. */
    travel(start: number, end: number): number | undefined;
    /**
     * The exhaustion second rounded toward the clear side. Infinity proves
     * strict shortfall by the terminal knot. Undefined indicates missing
     * coverage or a positive step smaller than one representable second.
     */
    advance(t: number, gap: number): number | undefined;
  }

  /** Queries on one bound geometry and world path pair. */
  export interface IImpact
    extends IAutoMovieResolveContactEvents.IContinuousRead {
    /** Reads a signed sample on the pair's closed coverage. */
    sample(
      t: number,
    ): IAutoMovieResolveContactEvents.IContinuousSample | undefined;
  }

  /** Fixed geometry ready to bind each collider's world motion law. */
  export interface IImpactBinding {
    preparePaths(
      a: IAutoMovieResolveContactEvents.IContinuousPath,
      b: IAutoMovieResolveContactEvents.IContinuousPath,
    ):
      | IAutoMovieMotionPreparationSuccess<IImpact>
      | IAutoMovieEngineRefusal<"coverage" | "path">;
  }

  /**
   * An upper bound on the speed of a polynomial curve segment given by its
   * Bezier control points: the greatest norm of its derivative's control points
   * `n (P[i+1] - P[i]) / h` (Farin 2002, §5.3 and §4.2).
   *
   * @param points The segment's control points, each a coordinate vector of the
   *   same dimension, at least two.
   * @param duration The segment's duration, seconds, positive.
   * @returns The bound, in coordinate units per second.
   */
  export function bezierSpeed(
    points: readonly (readonly number[])[],
    duration: number,
  ): number {
    const degree: number = points.length - 1;
    let most: number = 0;
    for (let i: number = 0; i < degree; ++i) {
      const a: readonly number[] = points[i]!;
      const b: readonly number[] = points[i + 1]!;
      let square: number = 0;
      for (let d: number = 0; d < a.length; ++d) {
        const step: number = b[d]! - a[d]!;
        square += step * step;
      }
      most = Math.max(most, Math.sqrt(square));
    }
    return (degree * most) / duration;
  }

  /**
   * An upper bound on the speed of a cubic Hermite segment, from its Bezier
   * points `p0, p0 + h v0 / 3, p1 - h v1 / 3, p1` (Farin 2002, §7.5).
   *
   * @param p0 The value at the segment's start.
   * @param v0 The velocity there, units per second.
   * @param p1 The value at the segment's end.
   * @param v1 The velocity there, units per second.
   * @param duration The segment's duration, seconds, positive.
   * @returns The bound, units per second.
   */
  export function cubicHermiteSpeed(
    p0: readonly number[],
    v0: readonly number[],
    p1: readonly number[],
    v1: readonly number[],
    duration: number,
  ): number {
    return bezierSpeed(
      [p0, combine(p0, v0, duration / 3), combine(p1, v1, -duration / 3), p1],
      duration,
    );
  }

  /**
   * An upper bound on the speed of a quintic Hermite segment, from its Bezier
   * points `p0`, `p0 + h v0 / 5`, `p0 + 2 h v0 / 5 + h^2 a0 / 20`, `p1 - 2 h v1
   * / 5 + h^2 a1 / 20`, `p1 - h v1 / 5`, `p1`: the Bernstein form's end
   * derivatives (Farin 2002, §5.3) matched to the ends' values, velocities and
   * accelerations.
   *
   * @param p0 The value at the segment's start.
   * @param v0 The velocity there, units per second.
   * @param a0 The acceleration there, units per second squared.
   * @param p1 The value at the segment's end.
   * @param v1 The velocity there, units per second.
   * @param a1 The acceleration there, units per second squared.
   * @param duration The segment's duration, seconds, positive.
   * @returns The bound, units per second.
   */
  export function quinticHermiteSpeed(
    p0: readonly number[],
    v0: readonly number[],
    a0: readonly number[],
    p1: readonly number[],
    v1: readonly number[],
    a1: readonly number[],
    duration: number,
  ): number {
    const h: number = duration;
    return bezierSpeed(
      [
        p0,
        combine(p0, v0, h / 5),
        combine(combine(p0, v0, (2 * h) / 5), a0, (h * h) / 20),
        combine(combine(p1, v1, (-2 * h) / 5), a1, (h * h) / 20),
        combine(p1, v1, -h / 5),
        p1,
      ],
      duration,
    );
  }

  /**
   * Bounds a point's speed using the root speed and aligned joint rates and levers.
   *
   * Uses the translation and angular lever terms from FCL ae86ecde7880,
   * BSD-3-Clause, tbv_motion_bound_visitor-inl.h. Units are metres and seconds.
   * Returns undefined when the terms cannot certify a finite upper speed.
   */
  export function chainSpeed(
    root: number,
    rates: readonly number[],
    levers: readonly number[],
  ): number | undefined {
    if (root < 0 || root === Infinity || rates.length !== levers.length)
      return undefined;
    let speed: IMotionKeyFraction = MotionKeyFraction.from(root);
    for (const [i, rate] of rates.entries()) {
      const lever: number = levers[i]!;
      if (rate < 0 || lever < 0 || rate === Infinity || lever === Infinity)
        return undefined;
      speed = MotionKeyFraction.add(
        speed,
        MotionKeyFraction.multiply(
          MotionKeyFraction.from(rate),
          MotionKeyFraction.from(lever),
        ),
      );
    }
    const upper: number = MotionKeyFraction.round(speed, 1);
    return upper < Infinity ? upper : undefined;
  }

  /** Prepares the covered integral of adjacent nonnegative speed bounds. */
  export function prepare(
    bounds: readonly IAutoMovieMotionLinearSpeedBound[],
  ):
    | IAutoMovieMotionPreparationSuccess<IPrepared>
    | IAutoMovieEngineRefusal<"coverage"> {
    return prepareMotionTravel(bounds);
  }

  /** Finds the first subsequent grid index a covered gap cannot skip. */
  export function nextGrid(
    bound: IWindow,
    grid: readonly number[],
    at: number,
    gap: number,
  ): number {
    const until: number | undefined = bound.advance(grid[at]!, gap);
    if (until === undefined) return at + 1;
    let lo: number = at + 1;
    let hi: number = grid.length;
    while (lo < hi) {
      const mid: number = lo + Math.floor((hi - lo) / 2);
      if (grid[mid]! <= bound.interval.end && grid[mid]! < until) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  }

  /**
   * Binds a pair of sphere colliders for continuous world contact queries.
   *
   * Affine paths prove occurrence, earliest time and classification by their
   * relative sphere cast. Covered rigid paths use conservative advancement.
   */
  export function timeOfImpact(
    a: IAutoMoviePhysicalShape,
    b: IAutoMoviePhysicalShape,
  ):
    | IAutoMovieMotionPreparationSuccess<IImpactBinding>
    | IAutoMovieEngineRefusal<"pair"> {
    function refuse(
      axis: string,
      value: number,
    ): IAutoMovieEngineRefusal<"pair"> {
      return {
        success: false,
        type: "pair",
        axis,
        value,
        feasible: null,
        fix: "Supply two finite positive-radius spheres with finite local centers.",
      };
    }
    function finite(p: IAutoMovieVector3): boolean {
      return (
        Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z)
      );
    }
    if (a.kind !== "sphere") return refuse("a.kind", 0);
    if (b.kind !== "sphere") return refuse("b.kind", 1);
    if (a.radius <= 0 || a.radius === Infinity)
      return refuse("a.radius", a.radius);
    if (b.radius <= 0 || b.radius === Infinity)
      return refuse("b.radius", b.radius);
    if (!finite(a.transform.position)) return refuse("a.transform.position", 0);
    if (!finite(b.transform.position)) return refuse("b.transform.position", 1);
    return { success: true, value: prepareSphereImpact(a, b) };
  }
}

/*
 * A coordinate vector plus another scaled: `a + s b`, componentwise.
 */
function combine(
  a: readonly number[],
  b: readonly number[],
  s: number,
): number[] {
  return a.map((value: number, d: number): number => value + s * b[d]!);
}
