import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { sum } from "../authored-measures/sum";

/**
 * The volume of a round room between its stations, over a third of pi, which leaves
 * the ratio of two rooms unchanged. Each stretch is a frustum of a cone.
 */
export function roundRoom<D extends string>(
  stations: readonly { readonly y: Bind<D>; readonly outer: Bind<D> }[],
): Bind<D> {
  const times = (left: Bind<D>, right: Bind<D>): Bind<D> => ({ operator: "*", left, right });
  return stations
    .slice(1)
    .map((over, index): Bind<D> => {
      const under = stations[index]!;
      return times(
        difference(over.y, under.y),
        sum(
          sum(times(under.outer, under.outer), times(under.outer, over.outer)),
          times(over.outer, over.outer),
        ),
      );
    })
    .reduce((total, one): Bind<D> => sum(total, one));
}

type Bind<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;
