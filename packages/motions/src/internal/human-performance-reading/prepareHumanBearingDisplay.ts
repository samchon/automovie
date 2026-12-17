import { AutoMovieCoreMath } from "@automovie/core";
import type {
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionInterval,
} from "@automovie/interface";

import { prepareHumanBearingTranslation } from "../group-contact/prepareHumanBearingTranslation";
import { hasDirectHumanDisplay as hasDirectDisplay } from "./display/hasDirectHumanDisplay";

/** Certify world transport of the complete placed pose, with passive bearing metadata. */
export function prepareHumanBearingDisplay(
  person: IAutoMovieMotionHumanSegment.IPerson,
  segment: IAutoMovieMotionHumanSegment,
  window: IAutoMovieMotionInterval,
): IAutoMovieMotionHumanPreparedPosture.IRigidTranslation | undefined {
  const { motion } = segment;
  const { entered } = person;
  if (
    !hasDirectDisplay(person, segment, window) ||
    motion.overlay === true ||
    motion.limits.length !== 0 ||
    motion.forces.length !== 0 ||
    window.end > segment.offset + motion.end ||
    entered === undefined ||
    entered(window.start) !== segment ||
    entered(AutoMovieCoreMath.adjacentFloat64(window.end, false)) !== segment ||
    motion.contacts.length > 1 ||
    motion.contacts.some((
      { part, region, kind, load, support, start, end },
    ): boolean =>
      kind !== "bear" || load !== 0 || support.kind !== "person" || support.type !== "region" ||
      (part !== "leftLowerArm" && part !== "rightLowerArm" &&
        (part !== "chest" || region !== "sternum" || support.region !== "upperBack")) ||
      segment.offset + start * motion.end !== window.start ||
      segment.offset + end * motion.end !== window.end,
    )
  )
    return undefined;
  return prepareHumanBearingTranslation(
    segment.composed.motion.tracks,
    window,
    0,
    segment.context.entry.pose,
  );
}
