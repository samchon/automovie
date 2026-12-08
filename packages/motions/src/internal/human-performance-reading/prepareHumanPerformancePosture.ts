import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import { findHumanPerson } from "../action-placement";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import type { HumanPerformanceFrameReader } from "./HumanPerformanceFrameReader";
import type { HumanReadRefusalAxis } from "./HumanReadRefusalAxis";
import { prepareAvailableHumanPerformanceFrame } from "./prepareAvailableHumanPerformanceFrame";
import { prepareMissingHumanPerformanceRead } from "./prepareMissingHumanPerformanceRead";

/**
 * A person's active posture at a film second, before layers: the posture the
 * active action writes, or the standing posture before the first.
 * Parameter subject: The person.
 * Parameter axis: For a law's read of another performer, the refusal's axis: the
 * read is cleared, and a person not placed yet placed first.
 * Parameter met: The person's meeting instant the reading action recorded when it
 * was placed, if they share a parallel group.
 * Returns: The reader of the posture on the channels given, all when absent.
 */
export function prepareHumanPerformancePosture(
  self: IHumanPerformanceState,
  subject: string,
  axis?: HumanReadRefusalAxis,
  met?: number,
): (
  t: number,
  channels?: readonly AutoMovieMotionHumanChannel[],
) => IAutoMovieMotionHumanPosture {
  const person: IAutoMovieMotionHumanSegment.IPerson | undefined =
    findHumanPerson(self, subject);
  if (person === undefined) return prepareMissingHumanPerformanceRead(self, subject);
  const frame: HumanPerformanceFrameReader = prepareAvailableHumanPerformanceFrame(
    self,
    person,
    axis,
    met,
  );
  return (
    t: number,
    channels?: readonly AutoMovieMotionHumanChannel[],
  ): IAutoMovieMotionHumanPosture => frame(t, channels).posture;
}
