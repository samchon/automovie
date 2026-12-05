import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanFlight, IAutoMovieMotionHumanPreparedPart } from "@automovie/interface";
import { prepare as prepareHumanFlightDiveLineupPrepare } from "../airborne-motion/prepare-human-flight-dive-lineup/prepare";

import { AutoMovieMotionHumanFlight } from "../../authoring/AutoMovieMotionHumanFlight";

/**
 * Bind dry shape changes from the displayed release to a hands-first entry.
 */
export function flightPrepareDive(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFlight.IDive,
): IAutoMovieMotionHumanFlight.IPreparedDive {
  const prepared: ReturnType<typeof prepareHumanFlightDiveLineupPrepare> =
    prepareHumanFlightDiveLineupPrepare(context, props, (entry) =>
      AutoMovieMotionHumanFlight.prepareWaterEntry(context, entry),
    );
  return {
    entry: prepared.entry,
    prepareLineup<Instant extends string>(
      lineup: IAutoMovieMotionHumanFlight.IDiveLineup<Instant>,
    ): IAutoMovieMotionHumanPreparedPart {
      const { phases, end, keys }: IAutoMovieMotionHumanFlight.IDiveLineup<Instant> = lineup;
      return prepared.prepareLineup(phases.time(end), keys?.map(({ time, posture }) => ({ time: phases.time(time), posture })));
    },
  };
}
