import type { AutoMovieArchetypeStairs } from "../../models/architecture/building/AutoMovieArchetypeStairs";
import { STAIRS_CLEARANCE } from "./STAIRS_CLEARANCE";
import { STAIRS_EXTENSION } from "./STAIRS_EXTENSION";

/** The least place the accessibility standard gives a stair's rail. */
export const STAIRS_BUILD: AutoMovieArchetypeStairs.IBuild = {
  clearance: STAIRS_CLEARANCE,
  extension: STAIRS_EXTENSION,
};
