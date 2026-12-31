import type { AutoMovieModelUnit } from "@automovie/interface";

type Lesser =
  | "plateThickness" | "columnDiameter" | "jointDiameter" | "forearmDiameter"
  | "handDiameter" | "wristLength" | "gripperHeight" | "fingerWidth";
type Dimension =
  | "shoulderHeight" | "baseDiameter" | "upperArm" | "forearm" | "hand"
  | "armDiameter" | "fingerLength" | "fingerThickness" | "jaw"
  | "waistTurn" | "shoulderTurn" | "elbowTurn" | "wristTurn" | "rollTurn"
  | "mass" | Lesser;
type Colored = "links" | "joints" | "fingers";

const ROBOT_ARM_COLORS: Readonly<Record<Colored, string>> = {
  links: "#e0861f",
  joints: "#2f3338",
  fingers: "#b9bcc2",
};

const ROBOT_ARM_UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
  shoulderHeight: "m", baseDiameter: "m", upperArm: "m", forearm: "m", hand: "m",
  armDiameter: "m", fingerLength: "m", fingerThickness: "m", jaw: "m",
  plateThickness: "m", columnDiameter: "m", jointDiameter: "m", forearmDiameter: "m",
  handDiameter: "m", wristLength: "m", gripperHeight: "m", fingerWidth: "m",
  waistTurn: "degrees", shoulderTurn: "degrees", elbowTurn: "degrees",
  wristTurn: "degrees", rollTurn: "degrees", mass: "kg",
};

const ROBOT_ARM_REFERENCE: Readonly<
  Record<Exclude<Dimension, Lesser>, number> & Partial<Record<Lesser, number>>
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
  waistTurn: 170,
  shoulderTurn: 100,
  elbowTurn: 130,
  wristTurn: 110,
  rollTurn: 180,
  mass: 65,
};

export const ROBOT_ARM_CONSTANTS = {
  colors: ROBOT_ARM_COLORS,
  units: ROBOT_ARM_UNITS,
  reference: ROBOT_ARM_REFERENCE,
};
