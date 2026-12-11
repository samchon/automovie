import type {
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import { findHumanPerson } from "../action-placement";
import { requireHumanValidation } from "../human-refusal-diagnostics/requireHumanValidation";
import {
  prepareAvailableHumanReadTime,
} from "../frame-composition/prepareAvailableHumanReadTime";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import type { HumanReadRefusalAxis } from "./HumanReadRefusalAxis";
import { prepareMissingHumanPerformanceRead } from "./prepareMissingHumanPerformanceRead";

/**
 * The film second a law reads another performer at: the asked one, or, for a
 * performer of the reader's own parallel group while an action is timed, no
 * later than the end of their placed actions when the reading action was
 * placed, where their part still waited; refused where the performer is not
 * known there.
 * Parameter subject: The performer read.
 * Parameter axis: The reader of the refusal's axis.
 * Parameter met: The performer's meeting instant the reader recorded when it was
 * placed, if it shares a parallel group with them.
 * Returns: The reader, at a film second, of the second to read the performer
 * at.
 * When where the performer is at that second is not
 * known yet.
 */
export function prepareHumanPerformanceWhen(
  self: IHumanPerformanceState,
  subject: string,
  axis: HumanReadRefusalAxis,
  met?: number,
): (t: number) => number {
  const person: IAutoMovieMotionHumanSegment.IPerson | undefined =
    findHumanPerson(self, subject);
  if (person === undefined) return prepareMissingHumanPerformanceRead(self, subject);
  const read: ReturnType<typeof prepareAvailableHumanReadTime> =
    prepareAvailableHumanReadTime(self, person, axis, met);
  return (t: number): number => requireHumanValidation(read(t));
}
