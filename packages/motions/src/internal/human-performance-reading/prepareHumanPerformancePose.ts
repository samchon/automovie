import type {
  IAutoMovieMotionHumanSegment,
  IAutoMoviePose,
} from "@automovie/interface";

import { findHumanPerson } from "../action-placement";
import { prepareReadSettledHumanPose } from "../frame-composition/prepareReadSettledHumanPose";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import { prepareHumanPerformancePoseOf } from "./prepareHumanPerformancePoseOf";
import { prepareMissingHumanPerformanceRead } from "./prepareMissingHumanPerformanceRead";

/**
 * A person's displayed canonical pose at a film second.
 * Parameter subject: The person.
 * Returns: The reader of the pose.
 */
export function prepareHumanPerformancePose(
  self: IHumanPerformanceState,
  subject: string,
  settled: boolean = false,
): (t: number) => IAutoMoviePose {
  const person: IAutoMovieMotionHumanSegment.IPerson | undefined =
    findHumanPerson(self, subject);
  return person === undefined
    ? prepareMissingHumanPerformanceRead(self, subject)
    : settled
      ? prepareReadSettledHumanPose(person)
      : prepareHumanPerformancePoseOf(person);
}
