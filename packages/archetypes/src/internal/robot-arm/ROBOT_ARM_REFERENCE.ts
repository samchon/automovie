import type { AutoMovieArchetypeRobotArm } from "../../models/architecture/interior/AutoMovieArchetypeRobotArm";

/** An authored layout; none was measured. */
export const ROBOT_ARM_REFERENCE: Readonly<
  Record<AutoMovieArchetypeRobotArm.Dimension, number>
> = {
  shoulderHeight: 0.45,
  baseDiameter: 0.36,
  upperArm: 0.6,
  forearm: 0.55,
  hand: 0.14,
  armDiameter: 0.12,
  fingerLength: 0.08,
  fingerThickness: 0.015,
  jaw: 0.09,
  mass: 65,
};
