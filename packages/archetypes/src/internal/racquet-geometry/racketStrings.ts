import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelOutlinePoint,
  IAutoMovieModelShapePattern,
} from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

/** Straight nylon strings ending on the inner rim. The crosses lie one gauge ahead of the mains. */
export function racketStrings<D extends string>(
  opening: IAutoMovieModelDeclaration.IBind<IAutoMovieModelOutlinePoint, D>,
  gauge: IAutoMovieModelDeclaration.IBind<number, D>,
  mains: IAutoMovieModelDeclaration.IBind<number, D>,
  crosses: IAutoMovieModelDeclaration.IBind<number, D>,
): IAutoMovieModelDeclaration.IBind<IAutoMovieModelShapePattern.IRuns, D> {
  return {
    type: "pattern",
    rule: {
      type: "strings",
      width: gauge,
      depth: gauge,
      panel: { outline: [opening] },
      // A family has one more gap than string because the rim closes both ends.
      families: [
        { along: { x: 0, y: 1 }, gaps: sum<D>(mains, 1), offset: scaled(-0.5, gauge) },
        { along: { x: 1, y: 0 }, gaps: sum<D>(crosses, 1), offset: scaled(0.5, gauge) },
      ],
    },
  };
}
