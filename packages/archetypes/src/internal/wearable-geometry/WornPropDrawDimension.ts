/**
 * Width, depth and height describe each form's selected geometry in metres.
 * Mass records kilograms. The band table specifies the physical meaning of
 * each value for the kind. `bridge` is a spectacle nose bridge's width and
 * `lensHeight` the clear height of a spectacle lens.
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
  | "lensHeight";
