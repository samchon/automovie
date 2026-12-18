import type { IAutoMovieCoreMotionPlan } from "@automovie/core";
import type {
  IAutoMovieErrorLocation,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionFrameSample,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IMovementRoot } from "../IMovementRoot";
import type { MovementError } from "../MovementError";
import type { MovementResult } from "../MovementResult";
import { locateMovementFindings } from "../locateMovementFindings";

/**
 * Put a kernel's root plan on the film clock.
 *
 * @param result The kernel's plan or its findings with the attempted plan.
 * @param location Where a finding without an address lies.
 * @param offset The film second of the plan's second zero.
 * @param extras What this course offers the joints beyond the root.
 * @returns The root's motion with the kernel's cues and closed-form rates.
 */
export function bindCoursePlan<Plan extends IAutoMovieCoreMotionPlan>(
  result: IAutoMovieResult<Plan, MovementError, Plan | null>,
  location: IAutoMovieErrorLocation,
  offset: number = 0,
  extras: (plan: Plan) => Partial<IMovementRoot> = (): Partial<IMovementRoot> => ({}),
): MovementResult<IMovementRoot> {
  const located: IAutoMovieResult<Plan, MovementError, Plan | null> =
    locateMovementFindings(result, "$input.course", location);
  if (located.success) return { ...located, value: bind(located.value) };
  return {
    ...located,
    value: located.value === null ? null : bind(located.value),
  };

  function bind(plan: Plan): IMovementRoot {
    const { start, end, instants, at }: IAutoMovieCoreMotionPlan = plan;
    return {
      span: { start: start + offset, end: end + offset },
      instants: instants.map(
        ({ label, time }): IAutoMovieMotionEntityPlan.IInstant => ({
          name: label,
          time: time + offset,
        }),
      ),
      at: (t: number): IAutoMovieRigidTransform => at(t - offset).transform,
      rate: (t: number): IAutoMovieMotionFrameSample => at(t - offset),
      ...extras(plan),
    };
  }
}
