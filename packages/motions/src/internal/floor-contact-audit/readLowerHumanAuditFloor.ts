import type { HumanAuditFloor } from "./HumanAuditFloor";

/** Keep plane candidates and collapse equal or horizontal floors. */
export function readLowerHumanAuditFloor(
  a: HumanAuditFloor,
  b: HumanAuditFloor | null,
): HumanAuditFloor {
  if (b === null) return a;
  if (typeof a === "number" && typeof b === "number") return Math.min(a, b);
  if (a === b) return a;
  return [
    ...(typeof a === "number" ? [a] : a),
    ...(typeof b === "number" ? [b] : b),
  ];
}
