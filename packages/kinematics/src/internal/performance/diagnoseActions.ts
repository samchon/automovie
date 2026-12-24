import type {
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieResult,
  IAutoMovieCompilerMotion as Motion,
} from "@automovie/interface";

import type { IPerformanceTiming } from "./IPerformanceTiming";
import type { IScheduleFinding } from "./IScheduleFinding";

/** Group all findings at their authored action, keeping repeated output rows in order. */
export function diagnoseActions(
  result: IAutoMovieResult<Schedule, Finding, Schedule | null>,
): ReturnType<Motion["audit"]["diagnose"]> {
  if (result.success && !result.value.calls.length) return { success: true, value: result.value.actions.map((
    row,
  ) => ({
    performer: row.performer, action: row.action, status: "admitted", findings: [], outcome: { success: true, value: row },
  })) };
  if (!result.success && !result.value) return { ...result, value: null };
  const data = result.value!;
  const failed = new Map<number, Map<number, ScheduledError[]>>();
  if (!result.success) for (const error of result.errors) {
    const [group, rawActor, field, rawAction] = error.segments;
    const i = Number(rawActor);
    const j = Number(rawAction);
    if (
      group !== "performers" ||
      field !== "actions" ||
      !Number.isInteger(i) ||
      !Number.isInteger(j)
    )
      return { ...result, value: null };
    let actor = failed.get(i);
    if (!actor) failed.set(i, actor = new Map());
    const errors = actor.get(j);
    if (errors) errors.push(error);
    else actor.set(j, [error]);
  }
  const rows: Motion.IOutcome[] = [];
  let index = 0;
  for (const call of data.calls) {
    const performer = data.performers[call.index]!;
    const action = call.action;
    const errors = failed.get(call.index)?.get(call.ordinal);
    if (errors) {
      const findings: Motion.IPlacedError[] = [];
      for (const error of errors)
        if (error.kind === "parameter" && error.act !== undefined &&
            error.instance !== undefined && error.axis !== undefined)
          findings.push({ ...error, domain: "motion", kind: "parameter", performer,
            act: error.act, instance: error.instance, axis: error.axis,
            feasible: error.feasible ?? null, source: error });
      const status = errors.some((e) => e.firstDroppedAction !== undefined)
        ? "blocked"
        : errors.some((e) => e.termination === "infeasible")
          ? "infeasible"
          : "undecided";
      rows.push({
        performer,
        action,
        ordinal: call.ordinal,
        status,
        findings,
        outcome: { success: false, value: null, errors },
      });
      failed.get(call.index)!.delete(call.ordinal);
    }
    while (
      data.actions[index]?.performer === performer &&
      data.actions[index]?.action === action
    ) {
      const value = data.actions[index++]!;
      if (!errors)
        rows.push({ performer, action, ordinal: call.ordinal, status: "admitted", findings: [], outcome: { success: true, value } });
    }
  }
  if (
    !result.success &&
    (index !== data.actions.length ||
    [...failed.values()].some((
    actor,
  ) => actor.size))
  )
    return { ...result, value: null };
  return { success: true, value: rows };
}
type Schedule = Pick<IPerformanceTiming, "actions" | "calls" | "performers">;

type ScheduledError = Finding & Pick<IScheduleFinding, "act" | "instance" | "axis">;
