import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanContactWindowGround,
  IAutoMovieMotionHumanContactWindowPropSupport,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareHumanGroundFrame } from "../floor-contact-audit/prepareHumanGroundFrame";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { isLevelFlightSupport } from "../jump/isLevelFlightSupport";
import { readHumanFrameProp } from "../reference-frames/readHumanFrameProp";
import { waterEntrySupport } from "./waterEntrySupport";

/** Read a horizontal bearing plane that stays still throughout the push or landing. */
export function fixedFlightSurface(
  context: IAutoMovieMotionHumanActionContext,
  support: IAutoMovieMotionHumanContactWindowGround | IAutoMovieMotionHumanContactWindowPropSupport,
): IAutoMovieResult<number, IAutoMovieMotionError, null> {
  if (support.kind === "ground") {
    const plane: IAutoMovieRigidTransform = prepareHumanGroundFrame(support);
    if (isLevelFlightSupport(plane))
      return { success: true, value: plane.position.y };
  } else {
    const reader: IAutoMovieMotionHumanPropReader | undefined =
      readHumanFrameProp(context, support.subject);
    if (reader?.prop.fixed === true && reader.prop.motion === undefined &&
        (support.point === undefined ||
          reader.prop.point?.(support.point)(context.offset, {}) === undefined))
      return waterEntrySupport(context, support);
  }
  return refuseHumanMotion({
    kind: "base",
    axis: "support",
    value: support,
    reason: "a flight needs a stationary, level bearing surface",
    fix: "choose level ground or a fixed fixture with a stationary upward-facing site",
  }, context.offset);
}
