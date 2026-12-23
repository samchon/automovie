/**
 * Length follows Z. Width measures a span or diameter depending on the kind.
 * Geometry uses metres and mass uses kilograms.
 */
export type GroomingPropDrawDimension = "length" | "width" | "thickness" | "mass"
  | "capLength" | "capDiameter" | "capTravel" | "headLength" | "headHeight"
  | "headWidth" | "caseLength" | "exposure" | "tipDiameter"
  | "toothHeight" | "toothWidth" | "toothGap" | "toothThickness";
