import { AutoMovieArchetypeDensity } from "../../models/core/AutoMovieArchetypeDensity";
import { PROJECTILE_ASH } from "./PROJECTILE_ASH";

/**
 * A bolt's steel head's density (`AutoMovieArchetypeDensity.STEEL`) over its
 * ash shaft's, which places the bolt's balance toward its head.
 */
export const PROJECTILE_STEEL_OVER_ASH: number = AutoMovieArchetypeDensity.STEEL /
  PROJECTILE_ASH;
