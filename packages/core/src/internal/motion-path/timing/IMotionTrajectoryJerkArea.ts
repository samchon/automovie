/**
 * One phase's start second, its distance integral by seconds into it, and the
 * integral before it.
 */
export interface IMotionTrajectoryJerkArea {
  start: number;
  area: (span: number) => number;
  before: number;
}
