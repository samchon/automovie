import type { IAutoMovieBodySet } from "@automovie/interface";

import { digitsOf } from "./digitsOf";
import type { TrialSide } from "./TrialSide";

/** The solids of one hand with its digits, without what it carries. */
export function handOf(body: string, side: TrialSide): IAutoMovieBodySet {
  return { bodies: [body], carried: false, only: [{ body, part: `${side}Hand` }, ...digitsOf(body, side).flatMap(({ links }) => links)] };
}
