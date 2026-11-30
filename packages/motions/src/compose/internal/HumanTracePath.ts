import type {
  IAutoMovieMotionHumanTrace,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanKnotTiming } from "../../posture/internal/HumanKnotTiming";
import { prepareHumanKnotCourse } from "../../posture/internal/prepareHumanKnotCourse";

/*
 * The private solver behind `AutoMovieMotionHumanTrace`: a path's via points
 * in its frame, and the path timed through them.
 *
 * The geometric path is the minimum-jerk path through the via points (Flash
 * and Hogan 1985, J Neurosci 5:1688; `HumanMinimumJerkSpline`), at rest at
 * both ends, and its timing the time-optimal one under a box on each
 * coordinate's rate and acceleration (TOPP-RA, Pham and Pham 2018, IEEE T-RO
 * 34:645; `HumanKnotTiming`). A window longer than the time-optimal timing is
 * filled by scaling the time uniformly, which keeps the path's shape and
 * slows every rate in proportion (Hollerbach 1984, ASME J Dyn Syst Meas
 * Control 106:102), so the path stays within its limits.
 */
export namespace HumanTracePath {
  /*
   * How many via points a circle is drawn through, its start repeated at its
   * end: 24 points place each within 1.2 % of the radius of the arc between
   * its neighbours (sagitta `r (1 - cos(pi / 24))`), below a millimetre for
   * any hand-sized circle.
   */
  export const CIRCLE: number = 24;

  /*
   * The greatest chord error of a timing grid interval, metres: a tenth of a
   * millimetre, below the contact tolerance (`contact.point`).
   */
  export const PRECISION: number = 1e-4;

  /*
   * The greatest share by which a rate or acceleration may pass its limit
   * between TOPP-RA's gridpoints.
   */
  export const OVERSHOOT: number = 0.02;

  /*
   * A path's via points in its frame, metres.
   * Parameter path: The path.
   * Parameter radius: A circle's radius, metres, resolved by the caller.
   * Parameter start: A circle's starting angle, radians from the frame's +X
   * toward +Z.
   * Returns: The points, consecutive points distinct.
   */
  export function points(
    path: IAutoMovieMotionHumanTrace.Path,
    radius: number,
    start: number,
  ): IAutoMovieVector3[] {
    if (path.type === "polyline") return path.points.map((p) => ({ ...p }));
    const out: IAutoMovieVector3[] = [];
    for (let k: number = 0; k <= CIRCLE; ++k) {
      const angle: number = start + (2 * Math.PI * k) / CIRCLE;
      out.push({
        x: radius * Math.cos(angle),
        y: 0,
        z: radius * Math.sin(angle),
      });
    }
    return out;
  }

  /*
   * The index of the first point that repeats the one before it, or -1.
   * Parameter points: The via points.
   * Returns: The index.
   */
  export function repeated(points: readonly IAutoMovieVector3[]): number {
    for (let k: number = 1; k < points.length; ++k) {
      const a: IAutoMovieVector3 = points[k - 1]!;
      const b: IAutoMovieVector3 = points[k]!;
      if (Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) === 0) return k;
    }
    return -1;
  }

  /*
   * The path's length along its straight segments, metres.
   * Parameter points: The via points.
   * Returns: The summed chord length.
   */
  export function length(points: readonly IAutoMovieVector3[]): number {
    let sum: number = 0;
    for (let k: number = 1; k < points.length; ++k) {
      const a: IAutoMovieVector3 = points[k - 1]!;
      const b: IAutoMovieVector3 = points[k]!;
      sum += Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
    }
    return sum;
  }

  /*
   * A path timed through its via points.
   */
  export interface ITimed {
    /*
     * The time-optimal duration under the limits, seconds.
     */
    duration: number;

    /*
     * The point at a second of the time-optimal timing, metres in the frame;
     * the first point before 0 and the last after `duration`.
     */
    at(seconds: number): IAutoMovieVector3;
  }

  /*
   * Time a path through its via points, rest to rest, under one limit box.
   * Parameter points: The via points, two or more, consecutive points
   * distinct.
   * Parameter limit: The greatest rate and acceleration of each coordinate.
   * Returns: The timed path.
   */
  export function time(
    points: readonly IAutoMovieVector3[],
    limit: HumanKnotTiming.ILimit,
  ): ITimed {
    const course: prepareHumanKnotCourse.ICourse = prepareHumanKnotCourse(
      points.map((p) => ({ position: [p.x, p.y, p.z], dwell: 0 })),
      {
        kind: "optimal",
        segments: points.slice(1).map((): HumanKnotTiming.ILimit => limit),
        precision: PRECISION,
        overshoot: OVERSHOOT,
      },
    );
    return {
      duration: course.end - course.start,
      at: (seconds: number): IAutoMovieVector3 => {
        const p: number[] = course.position(course.start + seconds);
        return { x: p[0]!, y: p[1]!, z: p[2]! };
      },
    };
  }
}
