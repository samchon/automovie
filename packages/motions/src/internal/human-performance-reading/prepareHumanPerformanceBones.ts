import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanSegment,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { findHumanPerson } from "../action-placement";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import type { HumanReadRefusalAxis } from "./HumanReadRefusalAxis";
import { prepareAvailableHumanPerformanceFrame } from "./prepareAvailableHumanPerformanceFrame";
import { prepareMissingHumanPerformanceRead } from "./prepareMissingHumanPerformanceRead";
import { preparePlacedHumanPerformanceBones } from "./preparePlacedHumanPerformanceBones";

/**
 * A person's world bones at a film second.
 * Parameter subject: The person.
 * Parameter requested: The bones asked for; every bone when absent.
 * Parameter axis: For a law's read of another performer, the refusal's axis: the
 * read is cleared, and a person not placed yet placed first, as a root or
 * posture read is.
 * Parameter met: The person's meeting instant the reading action recorded when it
 * was placed, if they share a parallel group.
 * Returns: The reader of resolved bones by rig bone.
 */
export function prepareHumanPerformanceBones(
  self: IHumanPerformanceState,
  subject: string,
  requested?: readonly AutoMovieHumanoidBone[],
  axis?: HumanReadRefusalAxis,
  met?: number,
): (t: number) => IAutoMovieResolvedBones {
  const person: IAutoMovieMotionHumanSegment.IPerson | undefined =
    findHumanPerson(self, subject);
  if (person === undefined) return prepareMissingHumanPerformanceRead(self, subject);
  // A law's read of another performer is cleared as a root or posture read
  // is (`prepareAvailable`), so a person not placed yet is never read standing
  // at their first pose.
  return preparePlacedHumanPerformanceBones(
    person.performer.body,
    prepareAvailableHumanPerformanceFrame(self, person, axis, met),
    requested,
  );
}
