import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeHarp } from "../../models/music/AutoMovieArchetypeHarp";
import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

/**
 * The neck starts at the first bend. Each following span contributes its rise
 * from the preceding bend, limited to that span of the outline.
 */
export function neckRise<D extends string>(
  bends: readonly AutoMovieArchetypeHarp.INeckPoint[],
  at: IAutoMovieModelDeclaration.IExpression<D>,
): IAutoMovieModelDeclaration.IExpression<D> {
  return bends.slice(1).reduce<IAutoMovieModelDeclaration.IExpression<D>>(
    (rise, end, index) => {
      const start = bends[index]!;
      const fraction = quotient<D>(difference(at, start.at), difference<D>(end.at, start.at));
      return sum<D>(rise, scaled<D>(difference<D>(end.rise, start.rise), {
        operator: "min",
        left: 1,
        right: { operator: "max", left: 0, right: fraction },
      }));
    },
    bends[0]!.rise,
  );
}
