import type { AutoMovieArchetypeToilet } from "../../models/architecture/interior/AutoMovieArchetypeToilet";

/**
 * The flush lever of a close-coupled toilet, metres and degrees. An estimate: the read sheet
 * draws a lever and gives no size of it.
 */
export const TOILET_FLUSH: Readonly<AutoMovieArchetypeToilet.IFlush> = {
  aside: 0.05,
  below: 0.06,
  stand: 0.025,
  length: 0.075,
  thick: 0.014,
  turn: 25,
};
