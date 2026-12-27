import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedRelation,
} from "@automovie/interface";

import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import type { IMeasureSource } from "../motion-measuring/IMeasureSource";
import { instantRange } from "../motion-measuring/instantRange";
import { nameStatement } from "../motion-measuring/nameStatement";
import type { prepareBearingMeasure } from "../motion-measuring/prepareBearingMeasure";
import { sampleSeen } from "../motion-measuring/sampleSeen";
import { sourceLoad } from "../motion-measuring/sourceLoad";
import { sourceOpen } from "../motion-measuring/sourceOpen";
import { holdsAt } from "../staged-motion/holdsAt";

/**
 * The force with which all relations of a site press on it, negative where they pull at it.
 *
 * Each force stands along the normal of its relation. While no relation holds the site nothing
 * presses.
 *
 * @param measure Reads what the contacts bear.
 */
export function sourcePress(
  context: IMeasureContext,
  relations: readonly IAutoMovieStagedRelation[],
  interval: IAutoMovieMotionInterval,
  measure?: ReturnType<typeof prepareBearingMeasure>,
): IMeasureSource {
  const loads: readonly {
    readonly during: IAutoMovieMotionInterval;
    readonly source: IMeasureSource;
  }[] = relations.map(({ interval: during, statement }) => {
    const index: number = context.statementAt(statement);
    const resolved = context.staging.statements[index];
    return {
      during,
      source: resolved?.statement.type === "relation" && resolved.frames.length >= 2
        ? sourceLoad(context, index, "normal", interval, measure)
        : {
            ...sourceOpen("N", `staging relation ${nameStatement(statement)}`),
            cuts: [during.start, during.end],
          },
    };
  });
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
