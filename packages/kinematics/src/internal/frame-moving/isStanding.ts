import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { holderLink } from "../frame-owners/holderLink";
import type { IRootSection } from "../root-carrying/IRootSection";
import { overlapInTime } from "../schedule-setting/overlapInTime";

/**
 * Whether the root of a body stands still in the world all along an interval.
 *
 * A fixed body does so only while no base, way or relation gives its root a place. It also
 * needs that whatever bears it stands still. The world always does.
 *
 * @param sections What gives each root its place, with the bases.
 */
export function isStanding(
  staging: IAutoMovieResolvedStaging,
  sections: readonly IRootSection[],
  body: number,
  interval: IAutoMovieMotionInterval,
): boolean {
  if (body === -1) return true;
  if (!staging.bodies[body]!.fixed) return false;
  return sections.every((section): boolean => {
    if (section.body !== body || !overlapInTime(section.interval, interval))
      return true;
    if (section.by !== "rest") return false;
    if (section.holder === -1) return true;
    const link: ReturnType<typeof holderLink> = holderLink(staging, body, section.holder);
    return (
      link !== null &&
      link.link <= 0 &&
      isStanding(staging, sections, link.body, {
        start: Math.max(section.interval.start, interval.start),
        end: Math.min(section.interval.end, interval.end),
      })
    );
  });
}
