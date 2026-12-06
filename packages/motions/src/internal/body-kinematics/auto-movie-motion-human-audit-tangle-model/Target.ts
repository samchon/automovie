import { prepareMotionHumanAuditDepths } from "../../collider-audit/prepareMotionHumanAuditDepths";

/**
 * A segment's depth reader at one placement of it.
 */
export type Target = ReturnType<
  ReturnType<typeof prepareMotionHumanAuditDepths>
>;
