import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { difference } from "../authored-measures/difference";

/** Signed radius of the supporting rim. An upright digit rests on the centre of its sole. */
export function soleRim(ahead: number): IAutoMovieModelDeclaration.IArithmetic<never> {
  return difference<never>(
    { operator: ">", left: ahead, right: 0 },
    { operator: ">", left: 0, right: ahead },
  );
}
