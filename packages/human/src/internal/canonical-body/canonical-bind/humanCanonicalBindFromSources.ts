import type { AutoMovieHumanCanonicalBind } from "../../../skeleton/rig/AutoMovieHumanCanonicalBind";
import { humanSternoclavicularOf } from "../../arm/sternoclavicular/humanSternoclavicularOf";
import type { IHumanBodySources } from "../../body-anatomy/IHumanBodySources";
import { humanSkeletonLawOf } from "../../kinematics/skeleton-law/humanSkeletonLawOf";
import { humanCanonicalFeet } from "./humanCanonicalFeet";

/**
 * Place the bind skeleton and heel planes from Human measurements. The
 * calibration frame has +X forward, +Y up and +Z left. Canonical preparation
 * carries the heel with the ankle.
 *
 * @param sources One person's resolved measurements and shared placements.
 * @returns Parent-first bind bones, stature and two heel-plane points, all in
 * Human calibration millimetres.
 */
export function humanCanonicalBindFromSources(
  sources: IHumanBodySources.IOriginal,
): AutoMovieHumanCanonicalBind.IOutput {
  const { stature, measures, headJoints: head } = sources;
  const limbs = sources.limbRest();
  return {
    bones: humanSkeletonLawOf({
      spine: {
        lordotic: measures.lordoticAngle,
        kyphotic: measures.kyphoticAngle,
      },
      limbs,
      sternoclavicular: humanSternoclavicularOf(
        measures,
        sources.shoulder.glenohumeral,
      ),
      head,
    }),
    stature,
    ...humanCanonicalFeet(sources, limbs),
  };
}
