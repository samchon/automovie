import { createHumanMotionAbort, type HumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";

export function flightMatArrivalRefusal(axis: string, value: unknown, reason: string): HumanMotionAbort {
  return createHumanMotionAbort({
    kind: "reach",
    axis,
    value,
    reason,
    fix: "stage a descending approach over a finite mat with feasible material travel",
  });
}
