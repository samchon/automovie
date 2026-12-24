import type { IAutoMovieHumanBodySources } from "@automovie/interface";

import type { AutoMovieHumanCanonicalBind } from "../../../skeleton/rig/AutoMovieHumanCanonicalBind";
import { humanSternoclavicularOf } from "../../arm/sternoclavicular/humanSternoclavicularOf";
import { humanEarPlaceAboveTragion } from "../../head/ear-place/humanEarPlaceAboveTragion";
import { humanSkeletonLawOf } from "../../kinematics/skeleton-law/humanSkeletonLawOf";
import { humanCanonicalFeet } from "./humanCanonicalFeet";

/**
 * Place the bind skeleton, heel planes and ear ray station from Human
 * measurements. The calibration frame has +X forward, +Y up and +Z left.
 * Canonical preparation carries the heel with the ankle and the ear ray
 * station with the head pivot.
 *
 * @param sources One person's resolved measurements and shared placements.
 * @returns Parent-first bind bones, stature, two heel-plane points and the
 * ear ray offset, all in Human calibration millimetres.
 */
export function humanCanonicalBindFromSources(
  sources: IAutoMovieHumanBodySources.IOriginal,
): AutoMovieHumanCanonicalBind.IOutput {
  const { stature, measures, headJoints: head } = sources;
  const limbs = sources.limbRest();
  return {
    bones: humanSkeletonLawOf({
      spine: { lordotic: measures.lordoticAngle, kyphotic: measures.kyphoticAngle },
      limbs,
      sternoclavicular: humanSternoclavicularOf(measures, sources.shoulder.glenohumeral),
      head,
    }),
    stature,
    ...humanCanonicalFeet(sources, limbs),
    earRayOffset: [
      head.tragion[0] - head.skull[0],
      head.tragion[1] - head.skull[1] +
        humanEarPlaceAboveTragion(sources.head.earPair.right, measures.sex),
      0,
    ],
  };
}
