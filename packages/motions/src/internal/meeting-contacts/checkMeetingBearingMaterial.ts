import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCorePhysics,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionError,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanMeetingBearingShape } from "./IHumanMeetingBearingShape";
import type { IHumanMeetingBearingShapeQuery } from "./IHumanMeetingBearingShapeQuery";
import { isOnMeetingBearingSurface } from "./isOnMeetingBearingSurface";
import { meetingBearingRefusal } from "./meetingBearingRefusal";

export function checkMeetingBearingMaterial(
  actor: readonly IHumanMeetingBearingShape[],
  partner: readonly IHumanMeetingBearingShape[],
  segment: AutoMovieHumanoidBone,
  target: AutoMovieHumanoidBone,
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  normalA: IAutoMovieVector3,
  normalB: IAutoMovieVector3,
  film: number,
): IAutoMovieResult.IFailure<null, IAutoMovieMotionError> | undefined {
  const site: number = AutoMovieCoreFilmTolerance.SITE;
  let contact: boolean = false;
  for (const left of actor)
    for (const right of partner) {
      const gap: number = Math.max(
        left.bounds.min.x - right.bounds.max.x,
        right.bounds.min.x - left.bounds.max.x,
        left.bounds.min.y - right.bounds.max.y,
        right.bounds.min.y - left.bounds.max.y,
        left.bounds.min.z - right.bounds.max.z,
        right.bounds.min.z - left.bounds.max.z,
      );
      const matching: boolean = left.bone === segment && right.bone === target;
      if (gap > (matching ? site : 0)) continue;
      const queryA: IHumanMeetingBearingShapeQuery = left.query ??=
        AutoMovieCorePhysics.prepareShapeContact(left.shape);
      const queryB: IHumanMeetingBearingShapeQuery = right.query ??=
        AutoMovieCorePhysics.prepareShapeContact(right.shape);
      const { distance } = AutoMovieCorePhysics.readShapePairContact(
        queryA,
        queryB,
        left.pose,
        right.pose,
        [left.bounds, right.bounds],
      );
      if (distance < -AutoMovieCoreFilmTolerance.SELF)
        return meetingBearingRefusal(
          "affordance", "holds[0]", { a: left.bone, b: right.bone, distance },
          `the displayed ${left.bone} and ${right.bone} have a ${(distance * 1000).toFixed(3)} mm signed gap outside the film bound`,
          film, a,
        );
      if (!contact && matching && distance <= site &&
          isOnMeetingBearingSurface(queryA, left.pose, a, normalA) && isOnMeetingBearingSurface(queryB, right.pose, b, normalB))
        contact = true;
    }
  if (!contact)
    return meetingBearingRefusal("affordance", "holds[0]", { segment, target }, "the named regions have no matching material contact", film, a);
  return undefined;
}
