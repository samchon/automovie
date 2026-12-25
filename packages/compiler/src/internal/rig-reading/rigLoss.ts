import type { IRigFinding } from "./IRigFinding";
import { rigFinding } from "./rigFinding";

/** Name in one warning all things that a rig does not carry for one reason, or nothing where there is none. */
export function rigLoss(
  names: readonly string[],
  reason: string,
): IRigFinding | null {
  return names.length === 0 ? null : rigFinding({
    kind: "unsupported",
    severity: "warning",
    segments: [],
    value: names.join(", "),
    expected: "A statement that a rig carries",
    reason,
    fix: "Nothing, where no motion needs it. State it in the rig of the model where one does.",
  });
}
