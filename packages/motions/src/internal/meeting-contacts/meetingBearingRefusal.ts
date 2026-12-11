import { createHumanMotionAbort, type HumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";

export function meetingBearingRefusal(kind: HumanMotionAbort["kind"], axis: string, value: unknown, reason: string): HumanMotionAbort {
  return createHumanMotionAbort({
    kind,
    axis,
    value,
    reason,
    fix: "stage the contacting regions on opposed material surfaces and keep their relative pose fixed",
  });
}
