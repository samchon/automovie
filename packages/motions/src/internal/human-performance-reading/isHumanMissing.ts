import type { HumanMotionAbort } from "../human-refusal-diagnostics/HumanMotionAbort";
import { HUMAN_MISSING_SUBJECT } from "./HUMAN_MISSING_SUBJECT";

/** Recognize a missing authored reference from the performance lookup. */
export function isHumanMissing(
  error: unknown,
  what: "performer" | "prop",
  subject: string,
): error is HumanMotionAbort {
  return (
    typeof error === "object" &&
    error !== null &&
    HUMAN_MISSING_SUBJECT in error &&
    error[HUMAN_MISSING_SUBJECT] === what &&
    "value" in error &&
    error.value === subject
  );
}
