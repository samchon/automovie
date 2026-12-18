import { AutoMovieCoreFilmTolerance, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionConditionVerdict,
  IAutoMovieMotionConditionWith,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { MovementError } from "../movement/MovementError";
import type { MovementResult } from "../movement/MovementResult";
import type { IMotionConditionReads } from "./IMotionConditionReads";
import { nameConditionTarget } from "./nameConditionTarget";
import { readConditionVerdict } from "./readConditionVerdict";
import { readConditionWindow } from "./readConditionWindow";

/**
 * Judge whether a body goes the way its moving support goes.
 *
 * The body's travel relative to the support is measured along the support's
 * own displacement, once over the window. A body standing on the support may
 * slip as far as a planted foot may. A support that goes nowhere has no way to
 * go against.
 */
export function judgeWith(
  condition: IAutoMovieMotionConditionWith,
  reads: IMotionConditionReads,
  path: string,
): MovementResult<IAutoMovieMotionConditionVerdict> {
  const { support }: IAutoMovieMotionConditionWith = condition;
  type Frame = (t: number) => IAutoMovieRigidTransform;
  const window: MovementResult<IAutoMovieMotionConditionVerdict.IInterval> =
    readConditionWindow(condition, reads, path);
  const body: MovementResult<Frame> = reads.frame(
    condition.body,
    `${path}.body`,
  );
  const carrier: MovementResult<Frame> = reads.frame(
    support,
    `${path}.support`,
  );
  if (!window.success || !body.success || !carrier.success)
    return {
      success: false,
      value: null,
      errors: [window, body, carrier].flatMap(
        (
          read: MovementResult<unknown>,
        ): readonly MovementError[] => (read.success ? [] : read.errors),
      ),
    };
  const { from, to }: IAutoMovieMotionConditionVerdict.IInterval = window.value;
  const gone = (frame: Frame): IAutoMovieVector3 =>
    AutoMovieCoreVector3.subtract(frame(to).position, frame(from).position);
  const carried: IAutoMovieVector3 = gone(carrier.value);
  const distance: number = AutoMovieCoreVector3.length(carried);
  const measured: number =
    distance === 0
      ? 0
      : AutoMovieCoreVector3.dot(
          AutoMovieCoreVector3.subtract(gone(body.value), carried),
          carried,
        ) / distance;
  return {
    success: true,
    value: readConditionVerdict(
      window.value,
      measured >= -AutoMovieCoreFilmTolerance.SLIP
        ? []
        : [
            {
              from,
              to,
              seconds: to,
              subject: nameConditionTarget(condition.body),
              other: support.link,
              measured,
              required: 0,
            },
          ],
    ),
  };
}
