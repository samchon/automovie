import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeRobotArm } from "../../models/architecture/interior/AutoMovieArchetypeRobotArm";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";

type Dimension = AutoMovieArchetypeRobotArm.Dimension;

const shoulderHeight = quantity<Dimension>("shoulderHeight");
const armDiameter = quantity<Dimension>("armDiameter");
const hand = quantity<Dimension>("hand");

/**
 * The estimated law of each lesser size whose author states none: the base
 * plate by the shoulder's height, the thinner and wider links by the upper arm
 * and the hand's two ends by its length.
 */
export const ROBOT_ARM_LAWS: Readonly<
  Record<
    AutoMovieArchetypeRobotArm.Lesser,
    IAutoMovieModelDeclaration.IArithmetic<Dimension>
  >
> = {
  plateThickness: scaled(0.12, shoulderHeight),
  columnDiameter: scaled(1.5, armDiameter),
  jointDiameter: scaled(1.2, armDiameter),
  forearmDiameter: scaled(0.8, armDiameter),
  handDiameter: scaled(0.6, armDiameter),
  fingerWidth: scaled(0.3, armDiameter),
  wristLength: scaled(0.4, hand),
  gripperHeight: scaled(0.2, hand),
};
