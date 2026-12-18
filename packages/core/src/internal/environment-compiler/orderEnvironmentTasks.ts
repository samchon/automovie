import type {
  IAutoMovieArchetypeError,
  IAutoMovieDependencyError,
  IAutoMovieDependencyPlan,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareDependencyPlan } from "../dependency/prepareDependencyPlan";
import type { IEnvironmentTask } from "./IEnvironmentTask";
import { createEnvironmentError } from "./createEnvironmentError";

/**
 * Put the steps in the order in which each finds its inputs.
 *
 * Only what a root needs is ordered, so a plan or a room that nobody reads is
 * not computed.
 *
 * @param environment The environment's id.
 * @param tasks The steps, whose needs are all among them.
 * @param roots Whether a step's result is published.
 * @returns The steps in order, or one finding for each circle of references.
 */
export function orderEnvironmentTasks(
  environment: string,
  tasks: readonly IEnvironmentTask[],
  roots: (task: IEnvironmentTask) => boolean,
): IAutoMovieResult<
  readonly IEnvironmentTask[],
  IAutoMovieArchetypeError,
  null
> {
  const slots: Map<string, number> = new Map(
    tasks.map((task: IEnvironmentTask, slot: number): [string, number] => [
      task.step.id,
      slot,
    ]),
  );
  const plan: IAutoMovieResult<
    IAutoMovieDependencyPlan,
    IAutoMovieDependencyError,
    null
  > = prepareDependencyPlan(
    tasks.map((task: IEnvironmentTask): number[] =>
      task.step.needs.map(({ id }): number => slots.get(id)!),
    ),
    "declaration",
  );
  if (!plan.success)
    return {
      success: false,
      value: null,
      errors: plan.errors.map(
        ({ witness }: IAutoMovieDependencyError): IAutoMovieArchetypeError =>
          describeCircle(environment, tasks, witness),
      ),
    };
  const wanted: number[] = [];
  for (const [slot, task] of tasks.entries()) if (roots(task)) wanted.push(slot);
  const order: IAutoMovieResult<
    readonly number[],
    IAutoMovieDependencyError,
    null
  > = plan.value.select(wanted);
  if (!order.success) throw new Error("A prepared step is not in its own plan");
  return {
    success: true,
    value: order.value.map((slot: number): IEnvironmentTask => tasks[slot]!),
  };
}

/** Name the entries and anchors that wait for each other. */
function describeCircle(
  environment: string,
  tasks: readonly IEnvironmentTask[],
  witness: readonly number[],
): IAutoMovieArchetypeError {
  const circle: string[] = witness.map(
    (slot: number): string => tasks[slot]!.step.id,
  );
  const task: IEnvironmentTask = tasks[witness[0]!]!;
  const path: string = task.step.needs.find(
    ({ id }): boolean => id === circle[1],
  )!.path;
  return createEnvironmentError(environment, task.entry, task.section, {
    kind: "parameter",
    axis: path,
    value: circle,
    reason: `these wait for each other: ${circle.join(" reads ")}`,
    fix: "place one of them without reading the others",
  });
}
