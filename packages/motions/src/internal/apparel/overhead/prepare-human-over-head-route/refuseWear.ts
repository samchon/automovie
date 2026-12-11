import { createHumanMotionAbort, type HumanMotionAbort } from "../../../human-refusal-diagnostics/humanMotionAbort";

/** Refusal for a worn shell the over-head route cannot carry. */
export function refuseWear(value: string, reason: string): HumanMotionAbort {
  return createHumanMotionAbort({
    kind: "affordance",
    axis: "wear",
    value,
    reason,
    fix: "use a held rigid shell with a compatible wear socket and both side walls",
  });
}
