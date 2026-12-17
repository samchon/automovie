import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanLimits,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { toHumanMotionError } from "../../human-refusal-diagnostics/toHumanMotionError";
import { readHumanLimits } from "../../reach-range/readHumanLimits";
import type { IMotionJointTerm } from "../terms/IMotionJointTerm";

/**
 * Narrow the joint ranges that every fit and every check reads.
 *
 * A bound only shrinks what a joint may do, so a range that is empty or leaves
 * the body's own is refused. Nothing is solved here: the fits take the ranges
 * as the bounds of their variables, as TrajOpt gives the variables of every
 * timestep the joint limits of the kinematic group
 * (`TrajOptProb::TrajOptProb`, `trajopt/src/problem_description.cpp`).
 *
 * @param context The action's context, whose body is narrowed.
 * @param phases The clock that names the terms' instants.
 * @param terms The bounds on joint values.
 * @returns A part with one limit per term, or every parameter finding.
 */
export function prepareJointLimits<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  phases: IAutoMovieMotionHumanPhases<Instant>,
  terms: readonly IMotionJointTerm<Instant>[],
): IAutoMovieResult<
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionError,
  null
> {
  const errors: IAutoMovieMotionError[] = [];
  const limits: IAutoMovieMotionHumanAuthoring.ILimit[] = [];
  const { joints: body }: IAutoMovieMotionHumanLimits = readHumanLimits(context);
  for (const { path, interval, joints } of terms) {
    const start: number = phases.time(interval.start);
    const end: number = phases.time(interval.end);
    if (end < start)
      errors.push(toHumanMotionError({
        performer: context.subject,
        kind: "parameter",
        axis: `${path}.props.end`,
        value: interval.end,
        feasible: { kind: "range", minimum: start, maximum: null, unit: "s" },
        reason: `the narrowing closes at ${end.toFixed(3)} s, before it opens at ${start.toFixed(3)} s`,
        fix: "name a closing instant at or after the opening one",
      }, context.offset + start));
    for (const [bone, joint] of Object.entries(joints) as [
      AutoMovieHumanoidBone,
      IAutoMovieMotionHumanLimits.IJoint,
    ][])
      for (const axis of ["flexion", "abduction", "twist"] as const) {
        const asked: IAutoMovieMotionHumanLimits.IRange = joint[axis];
        const own: IAutoMovieMotionHumanLimits.IRange | undefined =
          body[bone]?.[axis];
        const empty: boolean = !(asked.minimum <= asked.maximum);
        if (
          !empty &&
          (own === undefined ||
            (asked.minimum >= own.minimum && asked.maximum <= own.maximum))
        )
          continue;
        errors.push(toHumanMotionError({
          performer: context.subject,
          kind: "parameter",
          axis: `${path}.props.joints.${bone}.${axis}`,
          value: asked,
          feasible: {
            kind: "range",
            minimum: own?.minimum ?? null,
            maximum: own?.maximum ?? null,
            unit: "degrees",
          },
          reason: empty
            ? `${bone}'s ${axis} is narrowed to no range, ${asked.minimum} to ${asked.maximum} degrees`
            : `${bone}'s ${axis} range ${asked.minimum} to ${asked.maximum} degrees widens the body's own ${own!.minimum} to ${own!.maximum}`,
          fix: "narrow the axis to a range inside the body's own, its least angle first",
        }, context.offset + start));
      }
    limits.push({ joints, start, end });
  }
  return errors.length === 0
    ? { success: true, value: prepareHumanPart({ limits }) }
    : { success: false, value: null, errors };
}
