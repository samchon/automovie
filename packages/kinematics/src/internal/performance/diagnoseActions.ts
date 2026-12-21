import type {
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieCompilerMotion as Motion,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IPerformanceTiming } from "./IPerformanceTiming";

type Schedule = Pick<IPerformanceTiming, "actions" | "calls" | "performers">;

/** Group all findings at their authored action, keeping repeated output rows in order. */
export function diagnoseActions(
  result: IAutoMovieResult<Schedule, Finding, Schedule | null>,
): ReturnType<Motion["diagnose"]> {
  if (result.success && !result.value.calls.length) return { success: true, value: result.value.actions.map((row) => ({
    performer: row.performer, action: row.action, status: "admitted", findings: [], outcome: { success: true, value: row },
  })) };
  if (!result.success && !result.value) return { ...result, value: null };
  const data = result.value!;
  const failed = new Map<number, Map<number, Finding[]>>();
  if (!result.success) for (const error of result.errors) {
    const [group, i, field, j] = error.segments;
    if (group !== "performers" || field !== "actions" || typeof i !== "number" || typeof j !== "number")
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
        if (error.kind === "parameter" && "act" in error && typeof error.act === "string" &&
            "instance" in error && typeof error.instance === "number" && "axis" in error && typeof error.axis === "string")
          findings.push({ ...error, domain: "motion", kind: "parameter", performer,
            act: error.act, instance: error.instance, axis: error.axis,
            feasible: error.feasible ?? null, source: error });
      const status = errors.some((e) => e.firstDroppedAction !== undefined) ? "blocked"
        : errors.some(proven) ? "infeasible" : "unresolved";
      rows.push({ performer, action, ordinal: call.ordinal, status, findings, outcome: { success: false, value: null, errors } });
      failed.get(call.index)!.delete(call.ordinal);
    }
    while (data.actions[index]?.performer === performer && data.actions[index]?.action === action) {
      const value = data.actions[index++]!;
      if (!errors) rows.push({ performer, action, ordinal: call.ordinal, status: "admitted", findings: [], outcome: { success: true, value } });
    }
  }
  if (!result.success && (index !== data.actions.length || [...failed.values()].some((actor) => actor.size)))
    return { ...result, value: null };
  return { success: true, value: rows };
}

/** Failure to find a fit or the end of a search budget is not a proof. */
function proven({ termination, feasible, kind, value }: Finding): boolean {
  if (termination !== undefined) return termination === "infeasible";
  if (kind !== "parameter" || !feasible) return false;
  if (feasible.kind === "alternatives") return typeof value === "string" && !feasible.values.includes(value);
  if (typeof value !== "number" || !Number.isFinite(value)) return false;
  const { minimum, maximum, whole, open } = feasible;
  return (!!whole && !Number.isInteger(value)) ||
    (minimum !== null && (value < minimum || (value === minimum && (open === "minimum" || open === "both")))) ||
    (maximum !== null && (value > maximum || (value === maximum && (open === "maximum" || open === "both"))));
}
