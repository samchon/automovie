import type { AutoMovieCorePlanarSupport } from "../../kinematics/inverse/AutoMovieCorePlanarSupport";

/** Link names in the chain's fixed proximal-to-distal order. */
export const PLANAR_SUPPORT_LINKS: readonly (keyof AutoMovieCorePlanarSupport.ILinkValues<unknown>)[] = [
  "first",
  "second",
  "third",
  "fourth",
];
