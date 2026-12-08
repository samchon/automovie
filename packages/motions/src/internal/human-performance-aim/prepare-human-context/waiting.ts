import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";

import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";

/**
 * For each person, in the performance's order, a partner of an open group whose
 * part still waits: the end of their placed actions, past which their last
 * placed pose is read held; none for any other.
 */
export function waiting(
  self: IHumanPerformanceState,
  subject: string,
): readonly (number | undefined)[] {
  return self.people.map(
    ({
      performer,
      segments,
      intended,
    }: IAutoMovieMotionHumanSegment.IPerson): number | undefined =>
      performer.subject === subject ||
      self.meeting?.(performer.subject) === undefined ||
      intended.length <= segments.length
        ? undefined
        : (segments.at(-1)?.end ?? 0),
  );
}
