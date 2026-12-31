import type { PramDrawnDimension } from "./PramDrawnDimension";

export type PramDimension =
  | PramDrawnDimension
  | "clearance"
  | "depth"
  | "floor"
  | "reach"
  | "grip"
  | "wheelWidth"
  | "wall"
  | "tyreDepth"
  | "wheelRim"
  | "spokeDiameter"
  | "castorTrail";
