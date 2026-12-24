import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieMotionFrameTarget as Target,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { rigSite } from "../performance/retainedRigs";
import type { IGoalContext } from "./IGoalContext";
import type { IPartnerHold } from "./IPartnerHold";
import { goalFrame } from "./goalFrame";

/**
 * Check that a touch has the partner's touched surface at its declared place.
 *
 * The partner's body has come there before the hand is laid on it. It is read
 * where the touch closes and opens, at the named instants between, and in the
 * middle between two of these.
 *
 * @reference `IAutoMovieMotionHumanMeeting.ILinkHold.at`
 */
export function checkTakenPlace(
  context: IGoalContext,
  { row, hold: { on }, partner, arrival, departure }: IPartnerHold,
  at: Target,
): IAutoMovieResult<null, IAutoMovieCompilerFinding, null> {
  const path: readonly string[] = [row.action, "holds", on.site, "at"];
  const until: number = Math.min(departure, row.interval.end);
  if (arrival > until) return { success: true, value: null };
  const named: number[] = [...new Set([arrival, until, ...row.instants.map((
    { filmSecond },
  ) => filmSecond)
    .filter((time) => arrival < time && time < until)])].sort((a, b) => a - b);
  for (
    const time of
    named.flatMap((second, index) =>
      index ? [(named[index - 1]! + second) / 2, second] : [second],
    )
  ) {
    const instant: Reader.IInstant = time === until && until > arrival
      ? { filmSecond: time, side: "left" }
      : { filmSecond: time };
    const owner = context.base(row.performer, instant);
    const touched = context.base(partner, instant);
    const rig = context.rigs.get(partner);
    const local = rig && touched?.bones && rigSite(rig, touched.bones, on.site);
    if (!owner || !touched || !local) return motionFailure("motion.link", "reference", partner, "two posed performers",
      "A linked body has no pose.", [...path]);
    const place = goalFrame(context, at, instant, owner);
    if (!place.success) return place;
    const miss: number = V.distance(
      Rigid.preparePoint(touched.root)(local.position),
      place.value.position,
    );
    // @todo A body that has to step, or to move an elbow, a knee or a foot, to
    //   bring the touched surface to its place: a common solve of two bodies
    //   joined by a touch.
    if (miss > Film.FILM_SITE) return motionFailure("motion.link", "reach", miss,
      "a place to which the partner brings the touched surface on standing feet",
      "The touched surface stays away from its declared place.", [...path],
      { termination: "exhausted", witness: { filmSecond: time, task: `takenPlace:${on.site}` } });
  }
  return { success: true, value: null };
}
