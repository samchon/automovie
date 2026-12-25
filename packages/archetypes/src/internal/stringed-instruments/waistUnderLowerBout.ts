import type { AutoMovieArchetypeCello } from "../../models/music/AutoMovieArchetypeCello";
import { BOUT_ENDS } from "./BOUT_ENDS";

/**
 * How far the end of the lower bout lies outside the waist's lower corner, as the
 * terms of a constraint: below zero the outline steps out where it ought to go in.
 *
 * @param form Where the bouts and the waist's corners lie along the body.
 * @returns The share of each width.
 */
export function waistUnderLowerBout({
  lowerEnd = BOUT_ENDS.lower,
  waist,
}: AutoMovieArchetypeCello.IOutline): { lowerBout: number; waist: number } {
  return {
    lowerBout: Math.cos((lowerEnd * Math.PI) / 180) / 2,
    waist: -waist[0]!.wide,
  };
}
