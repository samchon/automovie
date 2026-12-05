import type { IMotionTrajectoryJerkState } from "./IMotionTrajectoryJerkState";

/** The averaged profile. */
export interface ISmoothedMotionTrajectory {
  /** The window, seconds. */
  window: number;

  /** The second of the film's clock the entity comes to rest. */
  end: number;

  /** The state at a second of the film's clock. */
  at(t: number): IMotionTrajectoryJerkState;

  /** The first second of the film's clock a distance is reached. */
  when(distance: number): number;
}
