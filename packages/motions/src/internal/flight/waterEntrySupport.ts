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
import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";


/** The horizontal launch surface, frozen at action origin. */
export function waterEntrySupport(
  context: IAutoMovieMotionHumanActionContext,
  support: IAutoMovieMotionHumanFlight.IWaterEntry["support"],
): IAutoMovieResult<number, IAutoMovieMotionError, null> {
  if (support.kind === "ground") return { success: true, value: support.height ?? 0 };
  const admitted: IAutoMovieResult<IAutoMovieMotionHumanPerformanceAim.IResult, IAutoMovieMotionError, null> =
    readHumanValidation(context, (): IAutoMovieMotionHumanPerformanceAim.IResult => {
      if (support.point === undefined) {
        const frame: IAutoMovieRigidTransform = context
          .prop(support.subject)
          .frame(context.offset);
        return {
          point: frame.position,
          normal: AutoMovieEngineQuaternion.rotateVector(frame.rotation, {
            x: 0,
            y: 1,
            z: 0,
          }),
        };
      }
      return context.prepareAim({
        kind: "prop",
        subject: support.subject,
        point: support.point,
      })(context.offset);
    });
  if (!admitted.success) return admitted;
  const surface: IAutoMovieMotionHumanPerformanceAim.IResult = admitted.value;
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
  return { ...admitted, value: surface.point.y };
}
