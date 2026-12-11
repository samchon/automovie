import type {
  IAutoMovieMotionError,
  IAutoMovieResult,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropFlight,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionPropHold,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import { collectHumanGrips } from "../../prop-custody/collectHumanGrips";
import { prepareCloses as humanPropCatchHandsPrepareCloses } from "../../prop-interception/human-prop-catch-hands/prepareCloses";
import { readHumanPerformancePerson } from "../readHumanPerformancePerson";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";

/**
 * Check each staged grip against the completed, still uncached flight list.
 */
export function prepareAdmitCaptures(
  self: IHumanPerformanceState,
  state: IAutoMovieMotionHumanPerformanceState.IPropState,
): (flights: readonly IAutoMovieMotionHumanPropFlight.IFlight[]) => IAutoMovieResult<undefined, IAutoMovieMotionError, null> {
  const { prop }: IAutoMovieMotionHumanPerformanceState.IPropState = state;
  const { subject }: IAutoMovieMotionHumanProp = prop;
  return (
    flights: readonly IAutoMovieMotionHumanPropFlight.IFlight[],
  ): IAutoMovieResult<undefined, IAutoMovieMotionError, null> => {
    let next: number = 0;
    for (const grip of state.grips ?? collectHumanGrips(self, subject, prop)) {
      const caught: IAutoMovieMotionPropHold.ICapture | undefined =
        grip.caught;
      if (caught === undefined) continue;

      // Both lists are in film order. The latest launch owns a tie, and
      // an earlier launch cannot regain custody after a later launch.
      while (next < flights.length && flights[next]!.launch <= grip.start)
        ++next;
      const flight: IAutoMovieMotionHumanPropFlight.IFlight | undefined =
        flights[next - 1];
      if (
        flight?.published === caught.launch &&
        grip.start <= (flight.supersededAt ?? Infinity) &&
        flight.capturedAt === grip.start
      ) {
        const displayed: IAutoMovieRigidTransform = flight.frame(grip.start);
        if (
          caught.matches(displayed) &&
          humanPropCatchHandsPrepareCloses(self, grip)(displayed)
        )
          continue;
      }
      // The action that took the staged hold names the refusal: a stageCatch,
      // or a production's own catch law. A capture grip is that hold's.
      const held: IAutoMovieMotionHumanSegment.IHeld =
        readHumanPerformancePerson(self, grip.subject).holds.find(
          (h: IAutoMovieMotionHumanSegment.IHeld): boolean =>
            h.prop === subject && h.start === grip.start && h.caught === caught,
        )!;
      return refuseHumanMotion({
        kind: "reach",
        performer: grip.subject,
        act: held.source?.name ?? "the film's start",
        axis: "ball",
        value: subject,
        reason: `the final flight misses the staged interception at ${grip.start} s`,
        fix: "align the published launch and fit the receiving hand on an unobstructed path",
      }, grip.start);
    }
    return { success: true, value: undefined };
  };
}
