import type {
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropFlight,
} from "@automovie/interface";

import type { AutoMovieMotionHumanPerformance } from "../../perform/AutoMovieMotionHumanPerformance";
import { refuse } from "./refuse";
import { same } from "./same";

/**
 * Require each prefix flight to have transferred custody before this branch
 * route.
 */
export function checkFlights(
  source: Pick<AutoMovieMotionHumanPerformance, "flights">,
  branch: Pick<AutoMovieMotionHumanPerformance, "flights">,
  prop: Pick<IAutoMovieMotionHumanProp, "subject">,
  join: number,
): void {
  function prefix(performance: Pick<AutoMovieMotionHumanPerformance, "flights">): unknown[] {
    return performance
      .flights(prop.subject)
      .filter(
        (flight: IAutoMovieMotionHumanPropFlight.IFlight): boolean =>
          flight.launch < join,
      )
      .map((flight: IAutoMovieMotionHumanPropFlight.IFlight): unknown => {
        if (
          (flight.capturedAt ?? Infinity) >= join &&
          (flight.end >= join || (flight.legs?.length ?? 0) > 0)
        )
          refuse(
            `flight of ${prop.subject} must settle or be captured before the join`,
          );
        return [
          flight.source.entry,
          flight.launch,
          flight.published,
          flight.capturedAt,
          flight.contact,
        ];
      });
  }
  if (!same(prefix(source), prefix(branch)))
    refuse(`the replacement changed a retained flight of ${prop.subject}`);
}
