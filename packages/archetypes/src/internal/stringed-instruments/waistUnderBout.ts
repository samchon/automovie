import type { IAutoMovieModelConstraint } from "@automovie/interface";

import type { AutoMovieArchetypeCello } from "../../models/music/AutoMovieArchetypeCello";
import { BOUT_ENDS } from "./BOUT_ENDS";

/**
 * How far the end of the upper bout lies outside the waist's upper corner, as the
 * terms of a constraint: below zero the outline steps out where it ought to go in.
 *
 * @param form Where the bouts and the waist's corners lie along the body.
 * @returns The share of each width.
 */
export function waistUnderBout({
  upperEnd = BOUT_ENDS.upper,
  waist,
}: AutoMovieArchetypeCello.IOutline): IAutoMovieModelConstraint<"upperBout" | "waist">["terms"] {
  return {
    upperBout: {
      operator: "/",
      left: { function: "cos", of: upperEnd },
      right: 2,
    },
    waist: { operator: "*", left: -1, right: waist[waist.length - 1]!.wide },
  };
}
