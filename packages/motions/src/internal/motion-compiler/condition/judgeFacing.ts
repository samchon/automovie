import { AutoMovieCoreMath } from "@automovie/core";
import type {
  IAutoMovieMotionConditionFacing,
  IAutoMovieMotionConditionVerdict,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { MovementError } from "../movement/MovementError";
import type { MovementResult } from "../movement/MovementResult";
import { refuseMovement } from "../movement/refuseMovement";
import type { IMotionConditionReads } from "./IMotionConditionReads";
import type { IMotionConditionSpan } from "./IMotionConditionSpan";
import { findConditionBreaches } from "./findConditionBreaches";
import { listConditionTimes } from "./listConditionTimes";
import { nameConditionTarget } from "./nameConditionTarget";
import { readConditionVerdict } from "./readConditionVerdict";
import { readConditionWindow } from "./readConditionWindow";
import { readFloorHeading } from "./readFloorHeading";

/** Judge whether a body faces another within a half angle of its aim. */
export function judgeFacing(
  condition: IAutoMovieMotionConditionFacing,
  reads: IMotionConditionReads,
  path: string,
): MovementResult<IAutoMovieMotionConditionVerdict> {
  const { aim, half }: IAutoMovieMotionConditionFacing = condition;
  type Frame = (t: number) => IAutoMovieRigidTransform;
  const window: MovementResult<IAutoMovieMotionConditionVerdict.IInterval> =
    readConditionWindow(condition, reads, path);
  const body: MovementResult<Frame> = reads.frame(
    condition.body,
    `${path}.body`,
  );
  const toward: MovementResult<Frame> = reads.frame(
    condition.toward,
    `${path}.toward`,
  );
  const angle: MovementResult<true> =
    half > 0
      ? { success: true, value: true }
      : refuseMovement<true | null>(
          {
            kind: "range",
            path: `${path}.half`,
            value: half,
            expected: "degrees above zero",
            feasible: {
              kind: "range",
              minimum: 0,
              maximum: null,
              unit: "degrees",
            },
            reason: "An aim without any width is never held.",
            fix: "Give a positive half angle.",
          },
          null,
        );
  if (!window.success || !body.success || !toward.success || !angle.success)
    return {
      success: false,
      value: null,
      errors: [window, body, toward, angle].flatMap(
        (
          read: MovementResult<unknown>,
        ): readonly MovementError[] => (read.success ? [] : read.errors),
      ),
    };

  const { value: ownAt }: { value: Frame } = body;
  const { value: otherAt }: { value: Frame } = toward;
  const off = (t: number): number => {
    const own: IAutoMovieRigidTransform = ownAt(t);
    const other: IAutoMovieRigidTransform = otherAt(t);
    const bearing: number = Math.atan2(
      other.position.x - own.position.x,
      other.position.z - own.position.z,
    );
    return Math.abs(
      AutoMovieCoreMath.wrapDegrees(
        ((bearing - readFloorHeading(own.rotation)) * 180) / Math.PI - aim,
      ),
    );
  };
  return {
    success: true,
    value: readConditionVerdict(
      window.value,
      findConditionBreaches(
        (t: number): number => off(t) - half,
        listConditionTimes(window.value, reads.step),
      ).map(
        (
          span: IMotionConditionSpan,
        ): IAutoMovieMotionConditionVerdict.IBreach => ({
          ...span,
          subject: nameConditionTarget(condition.body),
          measured: off(span.seconds),
          required: half,
        }),
      ),
    ),
  };
}
