import { prepareMotionHumanAuditDepths } from "../prepareMotionHumanAuditDepths";

/**
 * A segment's depth reader by its placement.
 */
export type Depths = ReturnType<typeof prepareMotionHumanAuditDepths>;
