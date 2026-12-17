import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanSharedCarry,
} from "@automovie/interface";

import { findHumanProp } from "../../action-placement/index";
import { prepareGuideHumanSharedCarry } from "../../assisted-transitions/prepareGuideHumanSharedCarry";
import { prepareActive as humanPropFlightPrepareActive } from "../../human-performance-reading/human-prop-flight/prepareActive";
import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import type { IHumanCustody } from "../../prop-custody/IHumanCustody";
import { prepareCustody } from "./prepareCustody";

/** Read the worn carrier with the same closure and precedence as the frame. */
export function prepareWearer(
  self: IHumanPerformanceState,
  subject: string,
): NonNullable<IAutoMovieMotionHumanPropReader["wearerAt"]> {
  const state: IAutoMovieMotionHumanPerformanceState.IPropState | undefined =
    findHumanProp(self, subject);
  if (state?.prop.motion !== undefined) return (): undefined => undefined;
  const select: (t: number) => IHumanCustody = prepareCustody(
    self,
    subject,
    state,
  );
  const guided: ReturnType<typeof prepareGuideHumanSharedCarry> =
    prepareGuideHumanSharedCarry(state?.sharedCarry ?? []);
  const flying: ReturnType<typeof humanPropFlightPrepareActive> =
    humanPropFlightPrepareActive(self, subject);
  return (
    t: number,
  ): ReturnType<NonNullable<IAutoMovieMotionHumanPropReader["wearerAt"]>> => {
    const custody: IHumanCustody = select(t);
    const { active, since }: IHumanCustody = custody;
    const settled: number = state?.driven?.at(t)?.end ?? -Infinity;
    if (active?.bone === undefined || t < settled || active.start < settled)
      return undefined;
    const episode: IAutoMovieMotionHumanSharedCarry.IPreparedEpisode | undefined = guided(
      t,
      custody,
    );
    return (episode === undefined || episode.start < settled) &&
      flying(t, Math.max(settled, since)) === undefined
      ? { subject: active.subject, bone: active.bone }
      : undefined;
  };
}
