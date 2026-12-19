/**
 * The skin's sizes that the hand posture's places are shares of, per the
 * wrist-to-knuckle-III reach of the rig they were read from.
 */
export interface IHumanHandPostureSection {
  /** The girth across the forearm at the wrist, which the palm's rows are per. */
  readonly wristGirth: number;

  /** The whole hand's depth across knuckle III, which the knuckles' box splits. */
  readonly knuckleDepth: number;
}
