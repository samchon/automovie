import type { IArmSwivelJoint } from "./IArmSwivelJoint";

/** An arm whose swivel limits are prepared once. */
export interface IArmSwivelProps {
  /** The shoulder joint. */
  readonly upper: IArmSwivelJoint;

  /** The elbow and forearm joint. */
  readonly lower: IArmSwivelJoint;

  /** The wrist joint. */
  readonly hand: IArmSwivelJoint;

  /**
   * How the fit hands the wrist's twist to a coaxial forearm: the forearm's
   * twist gains `carry` times the hand's, and the hand keeps none. Null when
   * the wrist keeps its own twist.
   */
  readonly carry: 1 | -1 | null;
}
