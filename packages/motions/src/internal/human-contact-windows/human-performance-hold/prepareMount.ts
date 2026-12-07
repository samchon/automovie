import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSharedCarry,
} from "@automovie/interface";

import { findHumanProp } from "../../action-placement/index";
import { prepareGuideHumanSharedCarry } from "../../assisted-transitions/prepareGuideHumanSharedCarry";
import { prepareActive as humanPropFlightPrepareActive } from "../../human-performance-reading/human-prop-flight/prepareActive";
import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import type { IHumanCustody } from "../../prop-custody/IHumanCustody";
import type { MountResult } from "./MountResult";
import { prepareCustody } from "./prepareCustody";

/**
 * The active mounted carrier, provided no newer flight has taken custody.
 */
export function prepareMount(
  self: IHumanPerformanceState,
  subject: string,
): (
  t: number,
) => Pick<IAutoMovieMotionHumanProp.IMounted, MountResult> | undefined {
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
  ): Pick<IAutoMovieMotionHumanProp.IMounted, MountResult> | undefined => {
    const custody: IHumanCustody = select(t);
    const { active, since } = custody;
    const settled: number = state?.driven?.at(t)?.end ?? -Infinity;
    if (active?.mount === undefined || active.start < settled) return undefined;
    const episode: IAutoMovieMotionHumanSharedCarry.IPreparedEpisode | undefined =
      guided(t, custody);
    return (episode === undefined || episode.start < settled) &&
      flying(t, Math.max(settled, since)) === undefined
      ? active.mount
      : undefined;
  };
}
