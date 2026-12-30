import type { IAutoMovieModelConstraint } from "@automovie/interface";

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
}: AutoMovieArchetypeCello.IOutline): IAutoMovieModelConstraint<"lowerBout" | "waist">["terms"] {
  return {
    lowerBout: {
      operator: "/",
      left: { function: "cos", of: lowerEnd },
      right: 2,
    },
    waist: { operator: "*", left: -1, right: waist[0]!.wide },
  };
}
