import { AutoMovieCoreMotionCrowd } from "@automovie/core";
import type {
  IAutoMovieMotionCourse,
  IAutoMovieMotionMoved,
  IAutoMovieMotionSpacingSteered,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IMovementRoot } from "../IMovementRoot";
import type { MovementResult } from "../MovementResult";
import type { PrepareMovement } from "../PrepareMovement";
import { bindCoursePlan } from "../course/bindCoursePlan";
import { prepareMovementCourse } from "../course/prepareMovementCourse";
import { locateMovementFindings } from "../locateMovementFindings";
import { refuseMovement } from "../refuseMovement";
import { moveGroupMember } from "./moveGroupMember";

/**
 * Steer a flock, a school or a swarm by its neighbours in three dimensions:
 * `AutoMovieCoreMotionCrowd.flock` (Couzin, Krause, James, Ruxton and Franks
 * 2002, J. Theor. Biol. 218:1), the law `aae68a6b2c` `AutoMovieMotionFlock`
 * called. The goal and each obstacle's centre follow their courses, prepared by
 * the course service; the window is the goal course's when it states none.
 *
 * @param spacing The members, their zones and the window.
 * @param prepare The movement service, for a course's carrier.
 * @returns One body per member in the agents' order, or the findings.
 */
export function prepareSteeredGroup(
  spacing: IAutoMovieMotionSpacingSteered,
  prepare: PrepareMovement,
): MovementResult<IAutoMovieMotionMoved> {
  const course = (
    declared: IAutoMovieMotionCourse,
  ): MovementResult<IMovementRoot> =>
    prepareMovementCourse(declared, [], spacing.start ?? 0, {}, prepare);
  const goal: MovementResult<IMovementRoot> | undefined =
    spacing.goal === undefined ? undefined : course(spacing.goal);
  if (goal !== undefined && !goal.success) return { ...goal, value: null };
  const centres: IMovementRoot[] = [];
  for (const obstacle of spacing.obstacles ?? []) {
    const centre: MovementResult<IMovementRoot> = course(obstacle.centre);
    if (!centre.success) return { ...centre, value: null };
    centres.push(centre.value);
  }
  const start: number | undefined = spacing.start ?? goal?.value.span?.start;
  const end: number | undefined = spacing.end ?? goal?.value.span?.end;
  if (start === undefined || end === undefined)
    return refuseMovement(
      {
        kind: "temporal",
        path: `$input.spacing.${start === undefined ? "start" : "end"}`,
        value: undefined,
        expected: "a film second, or a goal course with a clock",
        reason: "The group has no window to steer in.",
        fix: "Give the group its start and end, or a goal course that has them.",
      },
      null,
    );
  const position = (root: IMovementRoot) => (t: number): IAutoMovieVector3 =>
    root.at(t).position;
  const planned: ReturnType<typeof AutoMovieCoreMotionCrowd.flock> =
    AutoMovieCoreMotionCrowd.flock({
      agents: spacing.agents,
      repulsion: spacing.repulsion,
      orientation: spacing.orientation ?? spacing.repulsion,
      attraction: spacing.attraction,
      vision: spacing.vision,
      speed: spacing.speed,
      turn: spacing.turn,
      noise: spacing.noise,
      ...(goal === undefined ? {} : { goal: position(goal.value) }),
      ...(spacing.lead === undefined ? {} : { lead: spacing.lead }),
      ...(spacing.obstacles === undefined
        ? {}
        : {
            obstacles: spacing.obstacles.map((obstacle, i) => ({
              centre: position(centres[i]!),
              radius: obstacle.radius,
              ...(obstacle.fear === undefined ? {} : { fear: obstacle.fear }),
            })),
          }),
      ...(spacing.floor === undefined ? {} : { floor: spacing.floor }),
      ...(spacing.ceiling === undefined ? {} : { ceiling: spacing.ceiling }),
      start,
      end,
      ...(spacing.step === undefined ? {} : { step: spacing.step }),
      seed: spacing.seed,
    });
  const located: typeof planned = locateMovementFindings(planned, "$input.spacing");
  if (!located.success)
    return {
      success: false,
      value: null,
      errors: located.errors,
      ...(located.warnings === undefined ? {} : { warnings: located.warnings }),
    };
  const bodies: IAutoMovieMotionMoved.IBody[] = [];
  for (const agent of located.value.agents) {
    const bound: MovementResult<IMovementRoot> = bindCoursePlan(
      { success: true, value: agent },
      {},
    );
    if (!bound.success) return { ...bound, value: null };
    bodies.push(moveGroupMember(bound.value));
  }
  return { success: true, value: { bodies } };
}
