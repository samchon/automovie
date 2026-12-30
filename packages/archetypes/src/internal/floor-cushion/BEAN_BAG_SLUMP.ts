import type { AutoMovieArchetypeFloorCushion } from "../../models/furniture/AutoMovieArchetypeFloorCushion";

import { BEAN_BAG_PROFILE } from "./BEAN_BAG_PROFILE";

/**
 * A slumped bag where the author states no profile, an estimate. The filling
 * bulges below half height.
 */
export const BEAN_BAG_SLUMP: readonly AutoMovieArchetypeFloorCushion.ISlump[] = [
  ...BEAN_BAG_PROFILE.below,
  BEAN_BAG_PROFILE.seam,
  ...BEAN_BAG_PROFILE.above,
];
