import type { AutoMovieArchetypeRobotArm } from "../../models/architecture/interior/AutoMovieArchetypeRobotArm";

/** One authored layout: each figure is a choice that its author replaces, and none was measured. */
export const ROBOT_ARM_REFERENCE: AutoMovieArchetypeRobotArm.IMeasures = {
  shoulderHeight: 0.45,
  baseDiameter: 0.36,
  upperArm: 0.6,
  forearm: 0.55,
  hand: 0.14,
  armDiameter: 0.12,
  fingerLength: 0.08,
  fingerThickness: 0.015,
  jaw: 0.09,
  waistTurn: 170,
  shoulderTurn: 100,
  elbowTurn: 130,
  wristTurn: 110,
  rollTurn: 180,
  mass: 65,
};
