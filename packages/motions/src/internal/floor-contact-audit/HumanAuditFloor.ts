import type { HumanAuditGroundSurface } from "./HumanAuditGroundSurface";

/**
 * Floor candidates below the performer. Horizontal-only floors collapse to
 * their lowest elevation.
 */
export type HumanAuditFloor = number | readonly HumanAuditGroundSurface[];
