import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import type { AutoMovieKinematicsMomentTimes } from "../../services/AutoMovieKinematicsMomentTimes";
import { approachOf } from "../target-solving/approachOf";

/**
 * The moments of a staging, with those that are not decided yet and those that call something off.
 *
 * No event and no choice is judged yet, so their moments never come.
 */
export function openMoments(
  staging: IAutoMovieResolvedStaging,
): Pick<AutoMovieKinematicsMomentTimes.IProps, "moments" | "events" | "cuts"> {
  return {
    moments: staging.moments,
    events: [
      ...staging.statements.flatMap(({ statement, from }) => (statement.type === "instant" && statement.at?.type === "event" ? [from] : [])),
      ...staging.choices.map(({ moment }) => moment),
    ].map((moment) => ({ moment, second: null })),
    cuts: staging.statements.flatMap((resolved) => {
      const { cuts, from, to } = resolved;
      if (from === -1) return [];
      const approach = approachOf(resolved);
      const begins: number | undefined =
        approach !== null && approach.from !== null && approach.from !== from
          ? approach.from
          : undefined;
      return Array.from(cuts, (moment) => ({
        moment,
        from,
        to,
        ...(begins === undefined ? {} : { begins }),
      }));
    }),
  };
}
