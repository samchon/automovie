import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";
import type { IHumanFrame } from "./IHumanFrame";
import { findHumanPerson } from "../action-placement";
import { prepareReadHumanFrame } from "../frame-composition/prepareReadHumanFrame";
import { prepareMissingHumanPerformanceRead } from "./prepareMissingHumanPerformanceRead";

/**
 * A person's one evaluated frame at a film second, which every reader of that
 * person and second takes.
 */
export function prepareHumanPerformanceFrame(
  self: IAutoMovieMotionHumanPerformanceState,
  subject: string,
): (t: number) => IHumanFrame {
  const person: IAutoMovieMotionHumanSegment.IPerson | undefined =
    findHumanPerson(self, subject);
  return person === undefined
    ? prepareMissingHumanPerformanceRead(self, subject)
    : prepareReadHumanFrame(person);
}
