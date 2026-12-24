import type { IAutoMovieMotionInterval, IAutoMovieResolvedFrame, IAutoMovieResolvedStaging } from "@automovie/interface";

import type { IRootSection } from "./IRootSection";
import { holderLink } from "./holderLink";
import { overlapInTime } from "./overlapInTime";

/**
 * Whether a frame keeps its place in the world all along an interval, as far as the
 * declaration tells it before anything is worked out.
 *
 * It says no wherever something may move the frame: a joint between it and the root, a way,
 * a base, the mass of a body that nothing fixes, or a bearer that moves itself. A thing
 * without joints stands on what bears it.
 *
 * @param sections What gives each root its place, with the bases.
 */
export function isFrameStanding(
  staging: IAutoMovieResolvedStaging,
  sections: readonly IRootSection[],
  frame: IAutoMovieResolvedFrame,
  interval: IAutoMovieMotionInterval,
): boolean {
  if (frame.type === "fixed") return isLinkStanding(staging, sections, frame, interval);
  if (frame.type === "loose" || frame.rule.type === "mass") return false;
  // A frame at another moment is one place, whatever its body does.
  return frame.rule.type === "held" || frame.of.every((one) => isFrameStanding(staging, sections, one, interval));
}

function isLinkStanding(
  staging: IAutoMovieResolvedStaging,
  sections: readonly IRootSection[],
  { body, link }: { readonly body: number; readonly link: number },
  interval: IAutoMovieMotionInterval,
): boolean {
  if (body === -1) return true;
  const { rig, fixed } = staging.bodies[body]!;
  for (let one: number = link; one > 0; one = rig.links[one]!.parent) if (rig.links[one]!.count > 0) return false;
  return sections.every(({ body: other, interval: own, by, holder }): boolean => {
    if (other !== body || !overlapInTime(own, interval)) return true;
    if (by === "base" || typeof by === "object") return false;
    // A body with joints that nothing fixes is moved by its mass, also over what bears it.
    if (by === "rest" && !fixed && (holder === -1 || rig.coordinates.length > 0)) return false;
    const relation: number = by === "rest" ? holder : by;
    if (relation === -1) return true;
    const bearer: ReturnType<typeof holderLink> = holderLink(staging, body, relation);
    return (
      bearer !== null &&
      isLinkStanding(staging, sections, bearer, {
        start: Math.max(own.start, interval.start),
        end: Math.min(own.end, interval.end),
      })
    );
  });
}
