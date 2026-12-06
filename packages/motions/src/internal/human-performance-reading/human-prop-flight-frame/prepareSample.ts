import type { IAutoMovieMotionHumanPropFlight, IAutoMovieRigidTransform, IAutoMovieMotionHumanPropOutcome, IAutoMovieProjectileState } from "@automovie/interface";

import { prepareOriginFrame } from "./prepareOriginFrame";
import type { ILeg as ILegType } from "./ILeg";
import { prepareRested as humanPropFlightFramePrepareRested } from "./prepareRested";
import type { IRested } from "./IRested";
import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";

/**
 * Read the displayed world frame of a flight at film seconds.
 */
export function prepareSample(
  self: IHumanPerformanceState,
  latest: Omit<IAutoMovieMotionHumanPropFlight.IFlight, "frame">,
): (t: number) => IAutoMovieRigidTransform {
  const origin: ReturnType<typeof prepareOriginFrame> = prepareOriginFrame(
    latest.published.sphere,
  );
  const legs: readonly ILegType[] = (latest.legs ?? []).map(
    (leg: IAutoMovieMotionHumanPropOutcome.ILeg): ILegType => ({
      start: leg.start,
      end: leg.end,
      at: leg.at,
      contact:
        leg.contact === undefined
          ? undefined
          : humanPropFlightFramePrepareRested(self, leg.contact),
    }),
  );
  const first: IRested | undefined =
    latest.contact === undefined
      ? undefined
      : humanPropFlightFramePrepareRested(self, latest.contact);
  return (t: number): IAutoMovieRigidTransform => {
    const local: number = t - latest.launch;
    if (t < latest.end) {
      const state: IAutoMovieProjectileState = latest.at(local);
      return origin(state.position, state.rotation!);
    }

    // After the first contact: the leg running at that second, or the
    // contact the last one ended at.
    let contact: IRested = first!;
    for (const leg of legs) {
      if (local < leg.start) break;
      if (local < leg.end) {
        const state: IAutoMovieProjectileState = leg.at(local);
        return origin(state.position, state.rotation ?? contact.rotation);
      }
      contact = leg.contact!;
    }
    return contact.frame(t);
  };
}
