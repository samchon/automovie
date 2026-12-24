import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedRelation,
} from "@automovie/interface";

import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import type { IMeasureSource } from "../motion-measuring/IMeasureSource";
import { holdsAt } from "../motion-measuring/holdsAt";
import { instantRange } from "../motion-measuring/instantRange";
import { sameAddress } from "../motion-measuring/sameAddress";
import { sampleSeen } from "../motion-measuring/sampleSeen";
import { sourceLoad } from "../motion-measuring/sourceLoad";

/**
 * The force with which all relations of a site press on it, negative where they pull at it.
 *
 * Each force stands along the normal of its relation. While no relation holds the site nothing
 * presses.
 */
export function sourcePress(
  context: IMeasureContext,
  relations: readonly IAutoMovieStagedRelation[],
  interval: IAutoMovieMotionInterval,
): IMeasureSource {
  const loads: readonly {
    readonly during: IAutoMovieMotionInterval;
    readonly source: IMeasureSource;
  }[] = relations.map(({ interval: during, statement }) => ({
    during,
    source: sourceLoad(
      context,
      context.staging.statements.findIndex(({ address }) =>
        sameAddress(address, statement),
      ),
      "normal",
      interval,
    ),
  }));
  return {
    unit: "N",
    cuts: loads.flatMap(({ source }) => source.cuts),
    ...sampleSeen((second, side) => {
      let sum: number = 0;
      for (const { during, source } of loads) {
        if (!holdsAt(during, second, side)) continue;
        const one = source.read(second, side);
        if (one.type === "open") return one;
        sum += one.first;
      }
      return instantRange(sum);
    }),
  };
}
