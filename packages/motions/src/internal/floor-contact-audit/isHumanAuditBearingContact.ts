import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

/** Recognize windows that support body weight. */
export function isHumanAuditBearingContact(
  kind: IAutoMovieMotionHumanContactWindow["kind"],
): boolean {
  return (
    kind === "plant" ||
    kind === "pivot" ||
    kind === "seat" ||
    kind === "lie" ||
    kind === "bear"
  );
}
