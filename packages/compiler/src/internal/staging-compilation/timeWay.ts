import type { IAutoMovieResolvedStaging, IAutoMovieStagingResult, IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieKinematicsPathLaying, AutoMovieKinematicsPathTiming } from "@automovie/kinematics";

import type { IPasses } from "./IPasses";
import type { IWay } from "./IWay";
import { slopeOnWay } from "./slopeOnWay";
import { unitOf } from "./unitOf";

/**
 * Let time run along a way that was laid by its length.
 *
 * Its speeds at both ends are the stated ones, and it rests at every corner.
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
}): IAutoMovieStagingResult<AutoMovieKinematicsPathTiming.ITiming> {
  const { way, laid } = props;
  const { course } = way.course;
  const speedAt = (point: number): IAutoMovieVector3 | undefined =>
    course.type === "points" ? course.points[point]!.velocity : undefined;
  const answer: ReturnType<IPasses["timeWay"]> = props.passes.timeWay(unitOf(props.staging, way.statement), {
    along: way.along,
    pace: way.path.pace,
    start: slopeOnWay(laid.place, 0, way.course.start.rate),
    end:
      props.end ??
      slopeOnWay(laid.place, 1, course.type === "points" ? speedAt(course.points.length - 1) : null),
    duration: props.duration,
    marks: props.marks.map(([point, second]): AutoMovieKinematicsPathTiming.IMark => {
      const at: number = laid.passes[point]!;
      const velocity: IAutoMovieVector3 | undefined = speedAt(point);
      return { at, second, rate: velocity === undefined ? null : slopeOnWay(laid.place, at, velocity) };
    }),
    rests: Array.from(laid.corners, (at): AutoMovieKinematicsPathTiming.IRest => ({ at, seconds: 0 })),
    tolerance: props.staging.staging.tolerance.time,
    angle: props.staging.staging.tolerance.angle,
  });
  // @todo Take over a timing that stands beside an error. Until then the movement is timed again without its limits.
  return answer.success ? answer : { ...answer, value: null };
}
