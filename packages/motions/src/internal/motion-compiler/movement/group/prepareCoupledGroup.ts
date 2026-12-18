import {
  AutoMovieCoreMotionChain,
  AutoMovieCoreRigidTransform,
} from "@automovie/core";
import type {
  IAutoMovieErrorLocation,
  IAutoMovieMotionMoved,
  IAutoMovieMotionPose,
  IAutoMovieMotionSpacingCoupled,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IMovementRoot } from "../IMovementRoot";
import type { MovementResult } from "../MovementResult";
import { preparePathCourse } from "../course/preparePathCourse";
import { locateMovementFindings } from "../locateMovementFindings";
import { refuseMovement } from "../refuseMovement";

/**
 * Run members coupled one behind another along a path: a train's cars, a
 * roller coaster's. The first member's leading point runs the course and each
 * following one keeps its arc distance behind, laid as a chain on the curve
 * (Godot `7c97c29`, `scene/3d/path_3d.cpp` and `scene/3d/spline_ik_3d.cpp`),
 * the law `aae68a6b2c` `AutoMovieMotionRail.train` used. On an open track both
 * ends of the run keep the whole consist on it.
 *
 * @param spacing The course and the members, head to tail.
 * @returns One body per member, head first, with `depart` and `arrive`, or the
 *   findings.
 */
export function prepareCoupledGroup(
  spacing: IAutoMovieMotionSpacingCoupled,
): MovementResult<IAutoMovieMotionMoved> {
  const location: IAutoMovieErrorLocation = {};
  const course: MovementResult<IMovementRoot> = preparePathCourse(
    { type: "path", ...spacing.course },
    location,
  );
  if (!course.success) return { ...course, value: null };
  const { track, span, instants }: IMovementRoot = course.value;
  if (track === undefined || span === null)
    throw new Error("A path course must lay its track on a clock.");
  const laid: ReturnType<typeof AutoMovieCoreMotionChain.alongCurve> =
    locateMovementFindings(
      AutoMovieCoreMotionChain.alongCurve({
        path: track.path,
        links: spacing.members.map(({ entity, length, gap }) => ({
          link: entity.id,
          length,
          ...(gap === undefined ? {} : { gap }),
        })),
        head: track.head,
      }),
      "$input.spacing.members",
      location,
    );
  if (!laid.success) return { ...laid, value: null };
  if (!track.path.closed)
    for (const [axis, t] of [["start", span.start], ["end", span.end]] as const) {
      const value: number = track.head(t);
      const minimum: number = laid.value.length;
      const maximum: number = track.path.length;
      if (value < minimum || value > maximum)
        return refuseMovement(
          {
            kind: "range",
            path: "$input.spacing.course.run",
            value,
            feasible: { kind: "range", minimum, maximum, unit: "m" },
            expected: `the leading point's arc distance at the run's ${axis} within the occupied track`,
            reason: "The consist leaves the open track.",
            fix: "Keep the leading point between the consist's length and the track's end.",
            location,
          },
          null,
        );
    }
  const frames: (t: number) => readonly IAutoMovieRigidTransform[] =
    laid.value.at;
  const bodies: IAutoMovieMotionMoved.IBody[] = spacing.members.map(
    ({ entity, mount }, index): IAutoMovieMotionMoved.IBody => {
      const root = (t: number): IAutoMovieRigidTransform => {
        const frame: IAutoMovieRigidTransform = frames(t)[index]!;
        return mount === undefined
          ? frame
          : AutoMovieCoreRigidTransform.prepareCompose(frame)(mount);
      };
      return {
        entity,
        start: span.start,
        end: span.end,
        instants: [...instants],
        cycles: [],
        root,
        pose: (t: number): IAutoMovieMotionPose => ({
          root: root(t),
          links: {},
          travels: {},
        }),
        rate: (): null => null,
      };
    },
  );
  return { success: true, value: { bodies } };
}
