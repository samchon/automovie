import type { LIPSTICK_CUTS } from "./LIPSTICK_CUTS";

/**
 * Length follows Z. Width measures a span or diameter depending on the kind.
 * Geometry uses metres and mass uses kilograms. A lipstick's `baseLength` is the
 * ring that turns the bullet, its `bore` the hollow of the case above it and
 * `turn` the degrees from in to out. `pivot` is the degrees a razor's cartridge
 * gives and `bladeRise` how far its blades stand out. A toothbrush's bristles
 * are `bristleHeight` long and stand `tuftGap` apart.
 */
export type GroomingPropDrawDimension = keyof typeof LIPSTICK_CUTS.units
  | "length" | "width" | "thickness" | "mass"
  | "capLength" | "capDiameter" | "capTravel" | "headLength" | "headHeight"
  | "headWidth" | "caseLength" | "exposure" | "tipDiameter"
  | "toothHeight" | "toothWidth" | "toothGap" | "toothThickness"
  | "baseLength" | "bore" | "turn" | "pivot" | "bladeRise"
  | "bristleHeight" | "tuftGap";
