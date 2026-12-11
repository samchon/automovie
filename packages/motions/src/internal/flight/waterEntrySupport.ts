import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPerformanceAim,
  IAutoMovieRigidTransform,
  IAutoMovieResult,
} from "@automovie/interface";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";


/** The horizontal launch surface, frozen at action origin. */
export function waterEntrySupport(
  context: IAutoMovieMotionHumanActionContext,
  support: IAutoMovieMotionHumanFlight.IWaterEntry["support"],
): IAutoMovieResult<number, IAutoMovieMotionError, null> {
  if (support.kind === "ground") return { success: true, value: support.height ?? 0 };
  let surface: IAutoMovieMotionHumanPerformanceAim.IResult;
  try {
    if (support.point === undefined) {
      const frame: IAutoMovieRigidTransform = context
        .prop(support.subject)
        .frame(context.offset);
      surface = {
        point: frame.position,
        normal: AutoMovieEngineQuaternion.rotateVector(frame.rotation, {
          x: 0,
          y: 1,
          z: 0,
        }),
      };
    } else
      surface = context.prepareAim({
        kind: "prop",
        subject: support.subject,
        point: support.point,
      })(context.offset);
  } catch {
    return refuseHumanMotion({
      kind: "affordance",
      axis: "support",
      value: support.point ?? support.subject,
      reason: "the named launch support has no frame at the action's start",
      fix: "declare a launch prop and its level bearing frame",
    }, context.offset);
  }
  if (
    surface.normal.y <
    Math.cos((AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE * Math.PI) / 180)
  )
    return refuseHumanMotion({
      kind: "base",
      axis: "support",
      value: surface.normal.y,
      reason: "a supported dive requires a level launch surface",
      fix: "use an upward-facing horizontal bearing frame",
    }, context.offset, surface.point);
  return { success: true, value: surface.point.y };
}
