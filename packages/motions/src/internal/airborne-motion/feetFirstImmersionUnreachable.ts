import { createHumanMotionAbort, type HumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";

export function feetFirstImmersionUnreachable(value: unknown): HumanMotionAbort {
  return createHumanMotionAbort({
    kind: "reach",
    axis: "water",
    value,
    reason: "the leading foot needs a representable descending water crossing",
    fix: "place the launch and water so the foot crosses on the descending path",
  });
}
