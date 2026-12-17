import type {
  IAutoMovieMotionLead,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";
import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";
import { AutoMovieCoreMotionTrajectory } from "../../motion/trajectory/AutoMovieCoreMotionTrajectory";
import { firstDirection } from "./firstDirection";
import { heading } from "./heading";
import { prepareInterpolation } from "./prepareInterpolation";
import { prepareSegment } from "./prepareSegment";

/**
 * Prepare the station kept behind a holder along the holder's own path.
 */
export function leadPrepare(
  props: IAutoMovieMotionLead.IStation,
): IAutoMovieMotionLead.IStationed {
  const step: number =
    AutoMovieCoreMotionTrajectory.integrateMotionTrajectoryStep();
  const start: number = props.start;
  const end: number = props.end;
  const count: number = Math.max(1, Math.ceil((end - start) / step));
  const times: number[] = [];
  const points: IAutoMovieVector3[] = [];
  const lengths: number[] = [];
  for (let i: number = 0; i <= count; i++) {
    const t: number =
      i === count ? end : start + (i * (end - start)) / count;
    const point: IAutoMovieVector3 = props.path(t);
    times.push(t);
    lengths.push(
      i === 0
        ? 0
        : lengths[i - 1]! +
            AutoMovieCoreVector3.distance(points[i - 1]!, point),
    );
    points.push(point);
  }
  const about: (angleDeg: number) => IAutoMovieQuaternion =
    AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  const waiting: IAutoMovieQuaternion = heading(firstDirection(points), about);
  const headings: readonly IAutoMovieQuaternion[] = points
    .slice(1)
    .map(
      (to: IAutoMovieVector3, i: number): IAutoMovieQuaternion =>
        heading(AutoMovieCoreVector3.subtract(to, points[i]!), about),
    );
  // Each path segment's line, prepared on its two points.
  const along: readonly ((ratio: number) => IAutoMovieVector3)[] = points
    .slice(1)
    .map(
      (
        to: IAutoMovieVector3,
        i: number,
      ): ((ratio: number) => IAutoMovieVector3) =>
        AutoMovieCoreVector3.prepareLerp(points[i]!, to),
    );
  const walkedAt: (t: number) => number = prepareInterpolation(times, lengths);
  const segmentAt: (length: number) => number = prepareSegment(lengths);
  const distance: number = props.distance;
  return {
    root: (t: number): IAutoMovieRigidTransform => {
      const wanted: number =
        walkedAt(Math.min(end, Math.max(start, t))) - distance;
      if (wanted <= 0)
        return { position: points[0]!, rotation: { ...waiting } };
      const k: number = segmentAt(wanted);
      const span: number = lengths[k + 1]! - lengths[k]!;
      const u: number = span === 0 ? 0 : (wanted - lengths[k]!) / span;
      return {
        position: along[k]!(u),
        rotation: { ...headings[k]! },
      };
    },
  };
}
