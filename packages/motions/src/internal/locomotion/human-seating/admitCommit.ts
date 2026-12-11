import { createHumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";

/**
 * Refuses a low seat whose commit time differs from its seat contact.
 */
export function admitCommit(contact: number, commit: number): void {
  if (Math.abs(contact - commit) > 1e-9)
    throw createHumanMotionAbort({
      kind: "parameter",
      axis: "commit",
      value: commit,
      reason: "a low seat commits when the seat takes the body",
      fix: "place commit at seatContact",
    });
}
