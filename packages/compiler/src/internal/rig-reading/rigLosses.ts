import type { IRigFinding } from "./IRigFinding";
import { rigLoss } from "./rigLoss";

/** Name things that a rig does not carry, in one warning for each reason and in the order in which the reasons come up. */
export function rigLosses(
  lost: readonly (readonly [name: string, reason: string])[],
): readonly IRigFinding[] {
  const names: Map<string, string[]> = new Map();
  for (const [name, reason] of lost) {
    const own: string[] = names.get(reason) ?? [];
    own.push(name);
    names.set(reason, own);
  }
  return [...names].map(([reason, own]) => rigLoss(own, reason)).filter(
    (finding) => finding !== null,
  );
}
