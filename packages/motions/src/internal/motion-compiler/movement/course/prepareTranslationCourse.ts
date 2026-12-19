import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionCourseTranslation,
  IAutoMovieMotionFrameSample,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IMovementRoot } from "../IMovementRoot";
import type { MovementResult } from "../MovementResult";

/**
 * Translate a root at constant world velocity with its rotation fixed.
 *
 * The course has no clock of its own: its span is open and its closed-form
 * rate keeps the constant linear velocity with no angular motion or
 * acceleration.
 *
 * @param course The start frame and constant world velocity.
 * @returns The moving root.
 */
export function prepareTranslationCourse(
  course: IAutoMovieMotionCourseTranslation,
): MovementResult<IMovementRoot> {
  function at(t: number): IAutoMovieRigidTransform {
    return {
      position: AutoMovieCoreVector3.addScaled(
        course.frame.position,
        course.velocity,
        t,
      ),
      rotation: { ...course.frame.rotation },
    };
  }
  return {
    success: true,
    value: {
      span: null,
      instants: [],
      at,
      rate: (t: number): IAutoMovieMotionFrameSample => ({
        transform: at(t),
        velocity: { ...course.velocity },
        angularVelocity: AutoMovieCoreVector3.create(),
        acceleration: AutoMovieCoreVector3.create(),
      }),
    },
  };
}
