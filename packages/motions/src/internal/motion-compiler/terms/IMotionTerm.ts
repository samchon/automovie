import type { IMotionClearTerm } from "./IMotionClearTerm";
import type { IMotionGivenTerm } from "./IMotionGivenTerm";
import type { IMotionGoalTerm } from "./IMotionGoalTerm";
import type { IMotionJointTerm } from "./IMotionJointTerm";
import type { IMotionPathTerm } from "./IMotionPathTerm";
import type { IMotionStayTerm } from "./IMotionStayTerm";

/**
 * One requirement of a motion, in the form every service reads.
 *
 * Operations are hatched into terms as TrajOpt hatches each `TermInfo` into one
 * problem. A term names no action, so a service cannot depend on one.
 */
export type IMotionTerm<Instant extends string = string> =
  | IMotionGoalTerm<Instant>
  | IMotionStayTerm<Instant>
  | IMotionClearTerm<Instant>
  | IMotionJointTerm<Instant>
  | IMotionPathTerm<Instant>
  | IMotionGivenTerm<Instant>;
