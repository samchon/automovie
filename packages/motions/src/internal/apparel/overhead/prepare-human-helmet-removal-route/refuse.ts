import { createHumanMotionAbort, type HumanMotionAbort } from "../../../human-refusal-diagnostics/humanMotionAbort";

/** Refusal for a helmet removal the staged helmet or wearer cannot admit. */
export function refuse(
  kind: "affordance" | "base" | "participant" | "reach",
  axis: string,
  value: string,
  reason: string,
): HumanMotionAbort {
  return createHumanMotionAbort({
    kind,
    axis,
    value,
    reason,
    fix: "stage a rigid helmet with two reachable side walls on a still wearer",
  });
}
