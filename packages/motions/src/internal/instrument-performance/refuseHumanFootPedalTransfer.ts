import { createHumanMotionAbort, type HumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";

/** Diagnose an entry, plate or transfer pose the leg cannot use. */
export function refuseHumanFootPedalTransfer(
  reason: string,
): HumanMotionAbort {
  return createHumanMotionAbort({
    kind: "reach",
    axis: "staging",
    value: "pedal transfer",
    reason,
    fix: "stage a flat foot by a reachable pedal and give the transfer room above the ground",
  });
}
