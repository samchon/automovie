import type { AutoMovieGeometryPlanarSupport } from "../../kinematics/inverse/AutoMovieGeometryPlanarSupport";

/** Link names in the chain's fixed proximal-to-distal order. */
export const PLANAR_SUPPORT_LINKS: readonly (keyof AutoMovieGeometryPlanarSupport.ILinkValues<unknown>)[] = [
  "first",
  "second",
  "third",
  "fourth",
];
