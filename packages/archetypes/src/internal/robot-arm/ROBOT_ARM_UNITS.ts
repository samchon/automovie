import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeRobotArm } from "../../models/architecture/interior/AutoMovieArchetypeRobotArm";

/** Units of the measurements. */
export const ROBOT_ARM_UNITS: Readonly<
  Record<AutoMovieArchetypeRobotArm.Dimension, AutoMovieModelUnit>
> = {
  shoulderHeight: "m",
  baseDiameter: "m",
  upperArm: "m",
  forearm: "m",
  hand: "m",
  armDiameter: "m",
  fingerLength: "m",
  fingerThickness: "m",
  jaw: "m",
  plateThickness: "m",
  columnDiameter: "m",
  jointDiameter: "m",
  forearmDiameter: "m",
  handDiameter: "m",
  wristLength: "m",
  gripperHeight: "m",
  fingerWidth: "m",
  waistTurn: "degrees",
  shoulderTurn: "degrees",
  elbowTurn: "degrees",
  wristTurn: "degrees",
  rollTurn: "degrees",
  mass: "kg",
};
