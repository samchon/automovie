import type {
  IAutoMovieMotionHumanPropFlight,
  IAutoMovieMotionHumanPropOutcome,
  IAutoMovieProjectileState,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import type { ILeg as ILegType } from "./ILeg";
import type { IRested } from "./IRested";
import { prepareOriginFrame } from "./prepareOriginFrame";
import { prepareRested as humanPropFlightFramePrepareRested } from "./prepareRested";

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
    if (first === undefined || t < latest.end) {
      const state: IAutoMovieProjectileState = latest.at(
        Math.min(local, latest.end - latest.launch),
      );
      return origin(state.position, state.rotation!);
    }

    // After the first contact: the leg running at that second, or the
    // contact the last one ended at.
    let contact: IRested = first;
    for (const leg of legs) {
      if (local < leg.start) break;
      if (local < leg.end || (leg.contact === undefined &&
        leg === legs.at(-1))) {
        const state: IAutoMovieProjectileState = leg.at(
          Math.min(local, leg.end),
        );
        return origin(state.position, state.rotation ?? contact.rotation);
      }
      // Leaving the edge of a support starts a free flight without impact.
      if (leg.contact !== undefined) contact = leg.contact;
    }
    return contact.frame(t);
  };
}
