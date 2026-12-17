import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGripSwing,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { prepareReferenceFrameAt } from "../reference-frames/prepareReferenceFrameAt";
import type { IDriven } from "./IDriven";

/**
 * The line a swing turns about: the hinge frame it states, else the hinge the
 * operated part rides.
 *
 * @param context The performer.
 * @param swing The swing.
 * @param driven The articulation the part rides; none for a free part.
 * @param time The action second the hinge is read at.
 */
export function readSwingLine(
  context: IAutoMovieMotionHumanActionContext,
  swing: Pick<IAutoMovieMotionHumanGripSwing, "hinge">,
  driven: IDriven | undefined,
  time: number,
): IAutoMovieResult<NonNullable<IDriven["line"]>, IAutoMovieMotionError, null> {
  if (swing.hinge !== undefined) {
    const hinge: ReturnType<ReturnType<typeof prepareReferenceFrameAt>> =
      prepareReferenceFrameAt(context, { target: swing.hinge })(time);
    return hinge.success
      ? {
          ...hinge,
          value: {
            point: hinge.value.position,
            axis: AutoMovieCoreQuaternion.rotateVector(hinge.value.rotation, {
              x: 0,
              y: 1,
              z: 0,
            }),
          },
        }
      : hinge;
  }
  if (driven?.line !== undefined) return { success: true, value: driven.line };
  return refuseHumanMotion({
    performer: context.subject,
    kind: "affordance",
    axis: "mechanism.hinge",
    value: null,
    reason: "the swing has no hinge line to turn about",
    fix: "name the moving site of the prop's hinge, or state the hinge's frame",
  }, context.offset + time);
}
