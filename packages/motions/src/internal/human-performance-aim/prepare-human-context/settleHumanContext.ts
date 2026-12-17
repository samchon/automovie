import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionJointTiming,
} from "@automovie/interface";

import { fitJointTiming } from "../../authored-motion-timing/human-performance-joint/fitJointTiming";
import { cast as humanPerformanceMeetingCast } from "../../human-performance-reading/human-performance-meeting/cast";
import { plays as humanPerformanceMeetingPlays } from "../../human-performance-reading/human-performance-meeting/plays";
import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import type { Partner } from "./Partner";

/**
 * Keep the placed action's own meeting reader and select the joint timing
 * that applies at this action's start on the placed film.
 */
export function settleHumanContext(
  self: IHumanPerformanceState,
  context: IAutoMovieMotionHumanActionContext,
): IAutoMovieMotionHumanActionContext {
  const { subject, offset: start, timing }: IAutoMovieMotionHumanActionContext =
    context;
  function cast(partner: Partner): readonly string[] {
    return humanPerformanceMeetingCast([
      subject,
      ...("subject" in partner ? [partner] : partner).map(
        (
          other: IAutoMovieMotionHumanActionContext.IPartner,
        ): string => other.subject,
      ),
    ]);
  }
  return {
    ...context,
    settled: true,
    ...(timing === undefined
      ? {}
      : {
          timing: (
            ...[act, role, partner, needs, measure]: Parameters<typeof timing>
          ): ReturnType<typeof timing> => {
            const played: readonly string[] = cast(partner);
            const agreed: IAutoMovieMotionJointTiming | undefined = self.timings.find(
                (
                  record: IAutoMovieMotionHumanPerformanceState.IJointTimingRecord,
                ): boolean =>
                  record.act === act &&
                  humanPerformanceMeetingPlays(
                    record.roles.map(
                      ({
                        subject: of,
                      }: IAutoMovieMotionHumanPerformanceState.IJointRole): string =>
                        of,
                    ),
                    played,
                  ) &&
                  (record.agreed?.phases.at(-1)?.end ?? -Infinity) > start,
              )?.agreed;
            return agreed === undefined
              ? timing(act, role, partner, needs, measure)
              : fitJointTiming(agreed, subject, act, start, needs);
          },
        }),
  };
}
