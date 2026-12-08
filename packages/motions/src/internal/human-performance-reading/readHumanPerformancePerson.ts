import type {
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import { findHumanPerson } from "../action-placement";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import { refuseMissingHumanPerformer } from "./refuseMissingHumanPerformer";

/**
 * A person by subject, or a refusal listing the available performers.
 */
export function readHumanPerformancePerson(
  self: IHumanPerformanceState,
  subject: string,
): IAutoMovieMotionHumanSegment.IPerson {
  const person: IAutoMovieMotionHumanSegment.IPerson | undefined =
    findHumanPerson(self, subject);
  if (person === undefined) throw refuseMissingHumanPerformer(self, subject);
  return person;
}
