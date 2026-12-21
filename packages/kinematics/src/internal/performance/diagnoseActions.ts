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
  if (result.success) return { success: true, value: result.value.actions.map((row) => ({
    performer: row.performer, action: row.action, findings: [], outcome: { success: true, value: row },
  })) };
  const data = result.value;
  if (!data) return { ...result, value: null };
  const failed = new Map<number, Map<number, Finding[]>>();
  for (const error of result.errors) {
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
      rows.push({ performer, action, findings, outcome: { success: false, value: null, errors } });
      failed.get(call.index)!.delete(call.ordinal);
    }
    while (data.actions[index]?.performer === performer && data.actions[index]?.action === action) {
      const value = data.actions[index++]!;
      if (!errors) rows.push({ performer, action, findings: [], outcome: { success: true, value } });
    }
  }
  if (index !== data.actions.length || [...failed.values()].some((actor) => actor.size))
    return { ...result, value: null };
  return { success: true, value: rows };
}
