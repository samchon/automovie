import type { IAutoMovieMotionHumanPerformanceState, IAutoMovieMotionPropLaunch } from "@automovie/interface";

/**
 * Whether any action launches a prop.
 */
export function launched(
  self: IAutoMovieMotionHumanPerformanceState,
  subject: string,
): boolean {
  for (const person of self.people)
    for (const segment of [...person.segments, ...person.overlays])
      if (
        segment.motion.launches.some(
          (l: IAutoMovieMotionPropLaunch): boolean => l.prop === subject,
        )
      )
        return true;
  return false;
}
