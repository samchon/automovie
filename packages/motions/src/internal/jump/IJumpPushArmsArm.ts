import type { IJumpPushPhase } from "./IJumpPushPhase";

/**
 * One arm's readers.
 */
export interface IJumpPushArmsArm {
  /**
   * The upper arm's entered flexion rate, degrees per second; zero when
   * absent.
   */
  rate: number;

  /**
   * The upper-arm flexion at one current push sample, clinical degrees.
   */
  arm: (phase: IJumpPushPhase) => number;

  /**
   * How far the elbow stands from the jump's own elbow rule at one push
   * sample, clinical degrees: the run's bent elbow is carried out like its
   * shoulder, fading from its entered gap and gap rate to none at the
   * take-off, so the elbow is not straightened ahead of the arm swing.
   */
  elbow: (phase: IJumpPushPhase) => number;
}
