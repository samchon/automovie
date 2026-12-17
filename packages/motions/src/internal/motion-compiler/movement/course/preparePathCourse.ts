import {
  AutoMovieCoreMotionChain,
  AutoMovieCoreMotionMechanism,
  AutoMovieCoreMotionPath,
  AutoMovieCoreRigidTransform,
  type IAutoMovieCoreMotionChainAlong,
} from "@automovie/core";
import type {
  IAutoMovieErrorLocation,
  IAutoMovieMotionCoursePath,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IMovementRoot } from "../IMovementRoot";
import type { MovementError } from "../MovementError";
import type { MovementResult } from "../MovementResult";
import { locateMovementFindings } from "../locateMovementFindings";
import { refuseMovement } from "../refuseMovement";
import { preparePathRun } from "./preparePathRun";

/**
 * Run a root along a world path.
 *
 * One point on the path follows Jolt `7f019b7`,
 * `Jolt/Physics/Constraints/PathConstraint.cpp`. Two points follow Godot
 * `7c97c29`, `scene/3d/path_3d.cpp`, as one link of a chain laid on the curve.
 *
 * @param course The path, the run and the second point.
 * @param location Where a finding lies.
 * @returns The root with its `depart` and `arrive` cues, or a finding for a
 *   path or run its kernel refuses, or an end off an open path.
 */
export function preparePathCourse(
  course: IAutoMovieMotionCoursePath,
  location: IAutoMovieErrorLocation,
): MovementResult<IMovementRoot> {
  const path: ReturnType<typeof AutoMovieCoreMotionPath.prepare> =
    locateMovementFindings(
      AutoMovieCoreMotionPath.prepare(course.path),
      "$input.course.path",
      location,
    );
  if (!path.success) return path;
  const run: ReturnType<typeof preparePathRun> = preparePathRun(
    course.run,
    location,
  );
  if (!run.success) return { ...run, value: null };
  const { span, ends, head }: typeof run.value = run.value;

  const track: IAutoMovieResult<
    (t: number) => IAutoMovieRigidTransform,
    MovementError,
    null
  > = lay();
  if (!track.success) return track;
  if (!path.value.closed) {
    const minimum: number = course.span ?? 0;
    const maximum: number = path.value.length;
    const off: (typeof ends)[number] | undefined = ends.find(
      ({ value }): boolean => value < minimum || value > maximum,
    );
    if (off !== undefined)
      return refuseMovement(
        {
          kind: "range",
          path: `$input.course.${off.axis}`,
          value: off.value,
          feasible: { kind: "range", minimum, maximum, unit: "m" },
          expected: "an arc distance on the occupied track",
          reason: "The run leaves the open track.",
          fix: "Keep the leading point between the occupied length and the track's end.",
          location,
        },
        null,
      );
  }

  const frame: (t: number) => IAutoMovieRigidTransform = track.value;
  const mount: IAutoMovieRigidTransform | undefined = course.mount;
  return {
    success: true,
    value: {
      span,
      instants: [
        { name: "depart", time: span.start },
        { name: "arrive", time: span.end },
      ],
      at: mount === undefined
        ? frame
        : (t: number): IAutoMovieRigidTransform =>
            AutoMovieCoreRigidTransform.prepareCompose(frame(t))(mount),
      rate: (): null => null,
      track: { path: path.value, head },
    },
  };

  /** Lay the leading point, or the pair of points, on the path. */
  function lay(): IAutoMovieResult<
    (t: number) => IAutoMovieRigidTransform,
    MovementError,
    null
  > {
    const prepared: AutoMovieCoreMotionPath.IPrepared = path.value!;
    if (course.span === undefined) {
      const along: (distance: number) => IAutoMovieRigidTransform =
        AutoMovieCoreMotionMechanism.prepareAlong({ path: prepared, ratio: 1 });
      return {
        success: true,
        value: (t: number): IAutoMovieRigidTransform => along(head(t)),
      };
    }
    const laid: ReturnType<typeof AutoMovieCoreMotionChain.alongCurve> =
      AutoMovieCoreMotionChain.alongCurve({
        path: prepared,
        links: [{ link: "root", length: course.span }],
        head,
      });
    if (!laid.success)
      return locateMovementFindings(laid, "$input.course", location);
    const { at }: IAutoMovieCoreMotionChainAlong.ILaid = laid.value;
    return {
      success: true,
      value: (t: number): IAutoMovieRigidTransform => at(t)[0]!,
    };
  }
}
