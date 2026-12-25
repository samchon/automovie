import type {
  IAutoMovieResolvedStaging,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsPathLaying } from "../../services/AutoMovieKinematicsPathLaying";
import type { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import type { IPasses } from "../leg-solving/IPasses";
import { unitOf } from "../staging-opening/unitOf";
import type { IWay } from "./IWay";
import { slopeOnWay } from "./slopeOnWay";

/**
 * Let time run along a way that was laid by its length.
 *
 * Its speeds at both ends are the stated ones, and it rests at every corner. What cannot be had stands
 * beside the nearest timing, and only a way without any time has none.
 */
export function timeWay(props: {
  readonly passes: Pick<IPasses, "timeWay">;
  readonly staging: IAutoMovieResolvedStaging;
  readonly way: Pick<IWay, "statement" | "path" | "course" | "along">;
  readonly laid: AutoMovieKinematicsPathLaying.ILaid;
  /** Seconds it shall take, or `null` for the least. */
  readonly duration: number | null;
  /** Points with the seconds after the begin at which they are passed. */
  readonly marks: readonly (readonly [point: number, second: number])[];
  /** Change of the parameter per second at the end, in place of the stated speed. */
  readonly end?: number;
}): ReturnType<IPasses["timeWay"]> {
  const { way, laid } = props;
  const { course } = way.course;
  const speedAt = (point: number): IAutoMovieVector3 | undefined =>
    course.type === "points" ? course.points[point]!.velocity : undefined;
  const start: number = slopeOnWay(laid.place, 0, way.course.start.rate);
  const endVelocity: IAutoMovieVector3 | null | undefined =
    course.type === "points" ? speedAt(course.points.length - 1) : null;
  const end: number =
    props.end ??
    (endVelocity === undefined &&
    way.path.pace.type === "even" &&
    way.path.pace.ramp === 0
      ? start
      : slopeOnWay(laid.place, 1, endVelocity));
  return props.passes.timeWay(unitOf(props.staging, way.statement), {
    along: way.along,
    pace: way.path.pace,
    start,
    end,
    duration: props.duration,
    marks: props.marks.map((
      [point, second],
    ): AutoMovieKinematicsPathTiming.IMark => {
      const at: number = laid.passes[point]!;
      const velocity: IAutoMovieVector3 | undefined = speedAt(point);
      return { at, second, rate: velocity === undefined ? null : slopeOnWay(laid.place, at, velocity) };
    }),
    rests: Array.from(laid.corners, (at): AutoMovieKinematicsPathTiming.IRest => ({ at, seconds: 0 })),
    tolerance: props.staging.staging.tolerance.time,
    angle: props.staging.staging.tolerance.angle,
  });
}
