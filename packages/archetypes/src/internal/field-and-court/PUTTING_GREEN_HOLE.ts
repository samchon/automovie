import type { AutoMovieArchetypePuttingGreen } from "../../models/sport/field/AutoMovieArchetypePuttingGreen";
import { PUTTING_GREEN_CUP_DEPTH } from "./PUTTING_GREEN_CUP_DEPTH";
import { PUTTING_GREEN_CUP_DIAMETER } from "./PUTTING_GREEN_CUP_DIAMETER";

/** The Rules of Golf's hole over an authored 20 mm floor, metres. */
export const PUTTING_GREEN_HOLE: Readonly<AutoMovieArchetypePuttingGreen.IHole> = {
  diameter: PUTTING_GREEN_CUP_DIAMETER,
  depth: PUTTING_GREEN_CUP_DEPTH,
  floor: 0.02,
};
