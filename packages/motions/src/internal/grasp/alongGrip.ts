import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGrip,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";
import { prepareHumanFrame } from "../reference-frames/prepareHumanFrame";
import { humanValidationFailure } from "../human-refusal-diagnostics/humanValidationFailure";

/** Resolve the chosen bar point in affordance-local metres. */
export function alongGrip<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanGrip.IOn<Instant>,
  affordance: IAutoMovieAffordance,
  frame: (time: number) => IAutoMovieRigidTransform,
  start: number,
  along: number | "nearest",
): IAutoMovieResult<number, IAutoMovieMotionError, null> {
  const length: number | undefined = affordance.length;
  if (length === undefined || length <= 0)
    return humanValidationFailure(context, [{
      kind: "parameter",
      axis: "along",
      value: along,
      reason: `the affordance ${affordance.id} has no positive bar length`,
      fix: "choose an affordance with a length, or omit along",
    }], start);
  if (along !== "nearest") {
    if (along >= 0 && along <= 1)
      return { success: true, value: (along - 0.5) * length };
    return humanValidationFailure(context, [{
      kind: "parameter",
      axis: "along",
      value: along,
      feasible: { kind: "range", minimum: 0, maximum: 1, unit: "" },
      reason: "the share along the bar must be between its two ends",
      fix: "give a share from 0 to 1",
    }], start);
  }
  const beneath: IAutoMovieMotionHumanActionContext =
    props.beneath === undefined
      ? context
      : { ...context, beneath: [...(context.beneath ?? []), props.beneath] };
  const shoulder: IAutoMovieVector3 = prepareHumanFrame(beneath, {
    type: "link",
    link: `${props.side}UpperArm`,
  })(prepareHumanBeneath(beneath)).at(start).position;
  const site: IAutoMovieRigidTransform = frame(start);
  const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    site.rotation,
    { x: 1, y: 0, z: 0 },
  );
  // Godot 7c97c297793ce4711679491d34693a5719a79ebe, core/math/geometry_3d.h,
  // get_closest_point_to_segment, expressed in metres about the bar's centre.
  const value: number = Math.max(
    -length / 2,
    Math.min(
      length / 2,
      AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(shoulder, site.position),
        axis,
      ),
    ),
  );
  return { success: true, value };
}
