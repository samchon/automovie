import { createHumanMotionAbort, type HumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";

export function flightIncomingUnsupported(time: number): HumanMotionAbort {
  return createHumanMotionAbort({
    kind: "base",
    axis: "time",
    value: time,
    reason: "the splice has no displayed incoming interval or occurrence entry",
    fix: "end an incoming motion at the splice, or use the occurrence entry",
  });
}
