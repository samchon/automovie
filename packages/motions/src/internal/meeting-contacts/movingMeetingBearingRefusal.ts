import { createHumanMotionAbort, type HumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";

export function movingMeetingBearingRefusal(axis: string, value: unknown, reason: string): HumanMotionAbort {
  return createHumanMotionAbort({
    kind: "base",
    axis,
    value,
    reason,
    fix: "give both complete unplanted bases fixed joints and the same prepared world translation over the placed hold",
  });
}
