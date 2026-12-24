/**
 * The optional dimensions of an affordance, each a positive length in metres,
 * angle in degrees or load in newtons when present.
 */
export const DIMENSIONS: readonly (
  | "aperture"
  | "depth"
  | "length"
  | "width"
  | "height"
  | "radius"
  | "load"
  | "travel"
  | "reverse"
)[] = [
  "aperture",
  "depth",
  "length",
  "width",
  "height",
  "radius",
  "load",
  "travel",
  "reverse",
];
