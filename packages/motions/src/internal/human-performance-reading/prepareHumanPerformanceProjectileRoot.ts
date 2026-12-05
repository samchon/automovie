import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";
import { findHumanPerson } from "../action-placement";
import { prepareReadHumanPosition } from "../frame-composition/prepareReadHumanPosition";
import { prepareMissingHumanPerformanceRead } from "./prepareMissingHumanPerformanceRead";

/**
 * Read the same raw root for projectile broad-phase rejection.
 */
export function prepareHumanPerformanceProjectileRoot(
  self: IAutoMovieMotionHumanPerformanceState,
  subject: string,
): (t: number) => IAutoMovieMotionHumanPosture["root"] {
  const person: IAutoMovieMotionHumanSegment.IPerson | undefined =
    findHumanPerson(self, subject);
  return person === undefined
    ? prepareMissingHumanPerformanceRead(self, subject)
    : prepareReadHumanPosition(person);
}
