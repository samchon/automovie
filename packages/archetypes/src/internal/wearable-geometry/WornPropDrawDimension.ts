/**
 * Width, depth and height describe each form's selected geometry in metres.
 * Mass records kilograms. The band table specifies the physical meaning of
 * each value for the kind. `bridge` is a spectacle nose bridge's width and
 * `lensHeight` the clear height of a spectacle lens. `visorLength` is how far a
 * cap's visor stands before its crown and `cuffHeight` a knitted cuff's height.
 * `wristDiameter` is the wrist a closed watch strap circles and `crownDiameter`
 * a watch's winding crown.
 */
export type WornPropDrawDimension =
  | "width"
  | "depth"
  | "height"
  | "mass"
  | "thickness"
  | "holdShare"
  | "strapWidth"
  | "caseLength"
  | "bridge"
  | "lensHeight"
  | "visorLength"
  | "cuffHeight"
  | "wristDiameter"
  | "crownDiameter";
