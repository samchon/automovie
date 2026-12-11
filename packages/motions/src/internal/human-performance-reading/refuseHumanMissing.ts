import { createHumanMotionAbort, type HumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";

/**
 * The missing-performer or missing-prop refusal, listing the performance's own
 * performers or props as its alternatives. The caller throws it.
 * Parameter what: Whether a performer or a prop is missing.
 * Parameter subject: The missing subject.
 * Parameter known: The subjects of that kind the performance has.
 * Parameter axis: The refusal's axis; `what` when absent.
 * Returns: The refusal.
 */
export function refuseHumanMissing(
  what: "performer" | "prop",
  subject: string,
  known: readonly string[],
  axis: string = what,
): HumanMotionAbort {
  return createHumanMotionAbort({
    structural: true,
    kind: what === "prop" ? "affordance" : "participant",
    axis,
    value: subject,
    feasible: { kind: "alternatives", values: known },
    reason: `the performance has no ${what} named ${subject}`,
    fix: `name one of the performance's ${what}s, or add ${subject} to them`,
  });
}
