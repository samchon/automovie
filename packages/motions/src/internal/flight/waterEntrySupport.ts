import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
} from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPerformanceAim,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanFrame";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../partner-contact/withContactWarnings";

/** The world height of a horizontal flight surface at action origin. */
export function waterEntrySupport(
  context: IAutoMovieMotionHumanActionContext,
  support: NonNullable<IAutoMovieMotionHumanFlight.ITakeoff["support"]>,
): IAutoMovieResult<number, IAutoMovieMotionError, null> {
  if (support.kind === "ground")
    return { success: true, value: support.height ?? 0 };
  let admitted: IAutoMovieResult<IAutoMovieMotionHumanPerformanceAim.IResult, IAutoMovieMotionError, null>;
  if (support.point === undefined) {
    const frame: IAutoMovieResult<IAutoMovieRigidTransform, IAutoMovieMotionError, null> =
      AutoMovieMotionHumanFrame.prepareAt(context, {
        target: { type: "root", entity: support.subject },
      })(0);
    admitted = frame.success ? { ...frame, value: {
      point: frame.value.position,
      normal: AutoMovieCoreQuaternion.rotateVector(frame.value.rotation, { x: 0, y: 1, z: 0 }),
    } } : frame;
  } else
    admitted = context.prepareAim({
      kind: "prop",
      subject: support.subject,
      point: support.point,
    })(context.offset);
  if (!admitted.success) return {
    ...admitted,
    errors: admitted.errors.map((
      finding: IAutoMovieMotionError,
    ): IAutoMovieMotionError =>
      finding.kind === "affordance"
        ? { ...finding, path: "support", axis: "support" }
        : finding,
    ),
  };
  const surface: IAutoMovieMotionHumanPerformanceAim.IResult = admitted.value;
  if (
    surface.normal.y <
    Math.cos((AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE * Math.PI) / 180)
  )
    return withContactWarnings(refuseHumanMotion({
      kind: "base",
      axis: "support",
      value: surface.normal.y,
      reason: "a flight requires a level bearing surface",
      fix: "use an upward-facing horizontal bearing frame",
    }, context.offset, surface.point), admitted);
  return { ...admitted, value: surface.point.y };
}
