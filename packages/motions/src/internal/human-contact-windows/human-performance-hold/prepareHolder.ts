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

/**
 * The hand holding a prop at a film second, by the same custody the frame is
 * read by: the latest grip still holding it, when it is a hand's and no
 * flight has taken the prop since.
 *
 * @param self The performance's state.
 * @param subject The prop.
 * @returns The reader at a film second of the holding performer and hand, or
 * none.
 */
export function prepareHolder(
  self: IHumanPerformanceState,
  subject: string,
): (t: number) => IAutoMovieMotionHumanPropReader.IHolder | undefined {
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
  ): IAutoMovieMotionHumanPropReader.IHolder | undefined => {
    const custody: IHumanCustody = select(t);
    const { active, since } = custody;
    const episode:
      | IAutoMovieMotionHumanSharedCarry.IPreparedEpisode
      | undefined = guided(t, custody);
    if (episode !== undefined) {
      let primary: IAutoMovieMotionHumanSharedCarry.IPreparedRole | undefined;
      for (const role of episode.roles)
        if (
          role.start <= t &&
          t < role.end &&
          (primary === undefined || primary.start <= role.start)
        )
          primary = role;
      return primary === undefined || flying(t, since) !== undefined
        ? undefined
        : { subject: primary.subject, side: primary.hand };
    }
    return active === undefined ||
      active.bone !== undefined ||
      active.mount !== undefined ||
      flying(t, since) !== undefined
      ? undefined
      : { subject: active.subject, side: active.side };
  };
}
