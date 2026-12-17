import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPropFlight,
  IAutoMovieMotionPropLaunch,
} from "@automovie/interface";

import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import { collectHumanGrips } from "../../prop-custody/collectHumanGrips";
import { prepareSelectHumanFlight } from "../../prop-custody/prepareSelectHumanFlight";
import type { HumanPropLaunchRead } from "../../prop-flight/HumanPropLaunchRead";
import type { IHumanPropFlightOwnership } from "../../prop-flight/IHumanPropFlightOwnership";
import type { Handover } from "./Handover";
import type { IFlightOwnership } from "./IFlightOwnership";
import type { ILaunched } from "./ILaunched";
import type { ILaunches } from "./ILaunches";
import { collectLaunches } from "./collectLaunches";
import { prepareHandover } from "./prepareHandover";

/**
 * Prepare ownership for the synchronous probes of one placement solve.
 *
 * Contact changes a flight's pose, not its publication. A later release
 * or grip ends that publication. The caller admits the borrowed history
 * through its last probe before using it to plan the approach. A nested
 * sweep only sees its already flown prefix and keeps the exact live reader.
 */
export function prepareOwnership(
  self: IHumanPerformanceState,
  state: IAutoMovieMotionHumanPerformanceState.IPropState,
): IHumanPropFlightOwnership | undefined {
  if (
    !self.resolving ||
    state.activeFlight !== undefined ||
    state.flying !== undefined
  )
    return undefined;
  const { prop }: IAutoMovieMotionHumanPerformanceState.IPropState = state;
  const { launches }: ILaunches = collectLaunches(self, prop.subject, Infinity);
  const grips: readonly IAutoMovieMotionHumanPerformanceState.IGrip[] =
    state.grips ?? collectHumanGrips(self, prop.subject, prop);
  const handover: Handover = prepareHandover(grips);
  const history: readonly IFlightOwnership[] = launches.map(
    (
      { time, launch: published }: ILaunched,
      index: number,
    ): IFlightOwnership => {
      const supersededAt: number | undefined = handover(
        time,
        launches[index + 1]?.time,
      );
      return {
        launch: time,
        published,
        ...(supersededAt === undefined ? {} : { supersededAt }),
      };
    },
  );
  const active: ReturnType<typeof prepareSelectHumanFlight<IFlightOwnership>> =
    prepareSelectHumanFlight(history, true);
  return {
    launchAt: (t: number): IAutoMovieMotionPropLaunch | undefined =>
      active(t)?.published,
    admit(through: number): HumanPropLaunchRead {
      const placed: ReturnType<
        typeof prepareSelectHumanFlight<IAutoMovieMotionHumanPropFlight.IFlight>
      > = prepareSelectHumanFlight(state.flights(through), true);
      return (t: number): IAutoMovieMotionPropLaunch | undefined =>
        placed(t)?.published;
    },
  };
}
