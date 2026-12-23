import type { AutoMovieArchetypeSquashCourt } from "../../models/sport/court/AutoMovieArchetypeSquashCourt";
import { SQUASH_COURT_BACK } from "./SQUASH_COURT_BACK";
import { SQUASH_COURT_FRONT } from "./SQUASH_COURT_FRONT";
import { SQUASH_COURT_LENGTH } from "./SQUASH_COURT_LENGTH";
import { SQUASH_COURT_SHORT } from "./SQUASH_COURT_SHORT";
import { SQUASH_COURT_TIN } from "./SQUASH_COURT_TIN";
import { SQUASH_COURT_WIDTH } from "./SQUASH_COURT_WIDTH";

/**
 * What a squash court measures where its author says nothing, metres: the World
 * Squash Federation's singles court, with walls and a tin of authored thickness.
 */
export const SQUASH_COURT_REFERENCE: Readonly<
  Record<AutoMovieArchetypeSquashCourt.Shape, number>
> = {
  length: SQUASH_COURT_LENGTH,
  width: SQUASH_COURT_WIDTH,
  front: SQUASH_COURT_FRONT,
  back: SQUASH_COURT_BACK,
  tin: SQUASH_COURT_TIN,
  tinDepth: 0.02,
  short: SQUASH_COURT_SHORT,
  thickness: 0.1,
};
