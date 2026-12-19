import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSurfacePatch,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGrip,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { FORWARD } from "../../reference-frames/FORWARD";
import { measureFrameTargetDistance } from "../../reference-frames/measureFrameTargetDistance";
import { prepareReferenceFrameAt } from "../../reference-frames/prepareReferenceFrameAt";
import { UP } from "../../reference-frames/UP";

/**
 * Length of world up projected into the target plane below which the
 * projection vanishes. The core surface-patch evaluator uses the same
 * threshold (`packages/core/src/internal/motion-frame/motion-frame-surface-patch/prepareMotionFrameSurfaceOffset.ts`),
 * taking world forward when the projection vanishes.
 */
const SURFACE_PATCH_UP_VANISHES: number = 1e-6;

/**
 * Resolve a body grip's tangent-plane offset, measured toward the region's
 * left (`IAutoMovieMotionHumanGrip.IShift`), into the surface-patch offset
 * the frame evaluator applies (`IAutoMovieMotionFrameTargetSurfacePatch.IOffset`).
 *
 * The patch's forward axis is world up projected into the tangent plane, or
 * world forward where that projection vanishes, and its right axis is the
 * cross product of that forward and the plane's normal, as
 * `prepareMotionFrameSurfaceOffset` defines them.
 *
 * @param context The performer and its body measures.
 * @param target The region frame whose plane receives the displacement.
 * @param offset The authored offset, if any.
 * @param time The action second the region frame is read at.
 * @param axis The offset's address, for findings.
 * @returns The resolved surface-patch offset, or why its measure or frame
 *   could not be read.
 */
export function prepareGripBodyOffset(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget,
  offset:
    | IAutoMovieMotionFrameTargetSurfacePatch.IOffset
    | IAutoMovieMotionHumanGrip.IShift
    | undefined,
  time: number,
  axis: string = "offset",
): IAutoMovieResult<
  IAutoMovieMotionFrameTargetSurfacePatch.IOffset | undefined,
  IAutoMovieMotionError,
  null
> {
  if (offset === undefined || offset.type === "offset")
    return { success: true, value: offset };
  const measured: ReturnType<typeof measureFrameTargetDistance> =
    measureFrameTargetDistance(context, `${axis}.left`, offset.left);
  if (!measured.success) return measured;
  const frame: ReturnType<ReturnType<typeof prepareReferenceFrameAt>> =
    prepareReferenceFrameAt(context, { target })(time);
  if (!frame.success) return withContactWarnings(frame, measured);
  const left: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    frame.value.rotation,
    { x: 1, y: 0, z: 0 },
  );
  const normal: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    frame.value.rotation,
    { x: 0, y: 1, z: 0 },
  );
  const raised: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    UP,
    AutoMovieCoreVector3.scale(
      normal,
      AutoMovieCoreVector3.dot(UP, normal),
    ),
  );
  const tangent: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
    AutoMovieCoreVector3.length(raised) > SURFACE_PATCH_UP_VANISHES
      ? raised
      : AutoMovieCoreVector3.subtract(
          FORWARD,
          AutoMovieCoreVector3.scale(
            normal,
            AutoMovieCoreVector3.dot(FORWARD, normal),
          ),
        ),
  );
  const out: IAutoMovieVector3 = AutoMovieCoreVector3.cross(tangent, normal);
  return withContactWarnings({
    success: true,
    value: {
      type: "offset",
      up: AutoMovieCoreVector3.dot(left, tangent) * measured.value,
      out: AutoMovieCoreVector3.dot(left, out) * measured.value,
    },
  }, measured, frame);
}
