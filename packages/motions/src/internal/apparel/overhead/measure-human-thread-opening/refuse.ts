import { createHumanMotionAbort } from "../../../human-refusal-diagnostics/humanMotionAbort";

/** Report an unavailable opening at the supplied material pose. */
export function refuse(value: number | null, reason: string): never {
  throw createHumanMotionAbort({
    kind: "affordance",
    axis: "opening",
    value,
    reason,
    fix: "supply one open material boundary cycle at the threading key",
  });
}
