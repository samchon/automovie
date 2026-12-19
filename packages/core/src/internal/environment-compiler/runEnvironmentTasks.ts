import type { IAutoMovieArchetypeError } from "@automovie/interface";

import { sameModelValue } from "../model-compiler/sameModelValue";
import type { IEnvironmentFinding } from "./IEnvironmentFinding";
import type { IEnvironmentNeed } from "./IEnvironmentNeed";
import type { IEnvironmentRun } from "./IEnvironmentRun";
import type { IEnvironmentTask } from "./IEnvironmentTask";
import { createEnvironmentError } from "./createEnvironmentError";
import { holdSuppliedEnvironmentModel } from "./holdSuppliedEnvironmentModel";

/**
 * Run the steps in order, each unless an earlier compilation ran it with the same
 * source and the same inputs.
 *
 * A step whose input was refused stays out, because that refusal names the cause.
 *
 * @param environment The environment's id.
 * @param tasks The steps in order.
 * @param prior The runs of the last compilation.
 * @param findings Where the running step reports; emptied before each.
 * @param errors Takes the findings, under their entries' names.
 * @returns The runs by key.
 */
export function runEnvironmentTasks(
  environment: string,
  tasks: readonly IEnvironmentTask[],
  prior: ReadonlyMap<string, IEnvironmentRun>,
  findings: IEnvironmentFinding[],
  errors: IAutoMovieArchetypeError[],
): Map<string, IEnvironmentRun> {
  const runs: Map<string, IEnvironmentRun> = new Map();
  for (const { step, entry, section, source } of tasks) {
    const needs: string[] = step.needs.map(
      ({ id }: IEnvironmentNeed): string => id,
    );
    const inputs: unknown[] = needs.map(
      (id: string): unknown => runs.get(id)?.value,
    );
    if (inputs.includes(undefined)) continue;
    const last: IEnvironmentRun | undefined = prior.get(step.id);
    const run: IEnvironmentRun =
      last !== undefined &&
      sameModelValue(last.source, source, holdSuppliedEnvironmentModel) &&
      equal(last.needs, needs) &&
      equal(last.inputs, inputs)
        ? last
        : compute();
    runs.set(step.id, run);
    for (const finding of run.findings)
      errors.push(createEnvironmentError(environment, entry, section, finding));

    function compute(): IEnvironmentRun {
      findings.length = 0;
      const value: unknown = step.run(<Value>(id: string): Value => {
        const at: number = needs.indexOf(id);
        if (at === -1) throw new Error(`${step.id} reads ${id} without a need`);
        return inputs[at] as Value;
      });
      return { source, needs, inputs, value, findings: [...findings] };
    }
  }
  return runs;
}

/** Whether two lists hold the same values in the same order. */
function equal(left: readonly unknown[], right: readonly unknown[]): boolean {
  return (
    left.length === right.length &&
    left.every((value: unknown, at: number): boolean =>
      Object.is(value, right[at]),
    )
  );
}
