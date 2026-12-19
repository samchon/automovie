import { AutoMovieCoreKinematics } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanJoints,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanRepeat,
  IAutoMovieResult,
} from "@automovie/interface";

import { readHumanBone } from "../../body-kinematics/readHumanBone";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { prepareHumanRepeatedArm } from "../../repeat-placement/prepareHumanRepeatedArm";
import { prepareHumanRepeatedJoints } from "../../repeat-placement/prepareHumanRepeatedJoints";

/** Dispatch an authored repeat window after resolving its phase bounds. */
export function prepareRepeatedStroke<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanRepeat.IOf<Instant>,
): IAutoMovieResult<
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPreparedPart | null
> {
  const begins: number = props.phases.time(props.start);
  const ends: number = props.phases.time(props.end);
  if (ends <= begins)
    return refuseHumanMotion({
      performer: context.subject,
      kind: "parameter",
      axis: "end",
      value: props.end,
      reason: "a repeated stroke's last cycle ends after its first begins",
      fix: "name an end instant after the start instant",
    }, context.offset + begins);
  if (props.stroke.type === "joint")
    return prepareHumanRepeatedJoints(context, props, begins, ends);
  if (props.stroke.type === "orbit") {
    const stroke = props.stroke;
    if (stroke.bones.length === 0)
      return refuseHumanMotion({
        performer: context.subject,
        kind: "parameter",
        axis: "stroke.bones",
        value: 0,
        reason: "an orbit needs at least one bone",
        fix: "name the bones that circle",
      }, context.offset + begins);
    const angles: IAutoMovieMotionHumanJoints.Angles = {};
    const orbit: IAutoMovieMotionHumanJoints.Angles = {};
    for (const bone of stroke.bones) {
      const constraint = AutoMovieCoreKinematics.getConstraint(
        bone,
        readHumanBone(context.body, bone)?.constraint ?? null,
      );
      const flexion = constrainedShare(constraint?.flexion ?? null, stroke.flexion);
      const abduction = constrainedShare(constraint?.abduction ?? null, stroke.abduction);
      angles[bone] = [flexion, 0, 0];
      orbit[bone] = [0, abduction, 0];
    }
    return prepareHumanRepeatedJoints(
      context,
      {
        ...props,
        stroke: { type: "joint", angles, orbit },
      },
      begins,
      ends,
    );
  }
  return prepareHumanRepeatedArm(context, props, begins, ends);

  function constrainedShare(
    range: { min: number; max: number } | null,
    share: number,
  ): number {
    if (range === null) return 0;
    return share >= 0 ? share * range.max : -share * range.min;
  }
}
