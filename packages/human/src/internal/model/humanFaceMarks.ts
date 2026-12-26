import type {
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanHeadIdentity,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

import { humanBodyAnatomyResolve } from "../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import type { IHumanSkeletonLaw } from "../head/IHumanSkeletonLaw";
import { humanHeadAnatomyResolve } from "../head/head-anatomy/humanHeadAnatomyResolve";
import { humanHeadJointsOf } from "../head/head-joints/humanHeadJointsOf";
import { humanBitragionBreadth } from "../head/head-landmarks/humanBitragionBreadth";
import { humanHeadLandmarksOf } from "../head/head-landmarks/humanHeadLandmarksOf";
import type { IHumanFaceMarks } from "./IHumanFaceMarks";

/**
 * Place the nose and the ears of a person by the measures of the head, as the drawn skin has them.
 *
 * @returns `null` where the measures of the head contradict each other.
 */
export function humanFaceMarks(
  parameters: IAutoMovieHumanParameters,
): IHumanFaceMarks | null {
  try {
    const measures: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(
      parameters,
    );
    const head: IAutoMovieHumanHeadIdentity = humanHeadAnatomyResolve(
      parameters,
      measures,
    );
    const joints: IHumanSkeletonLaw.IHead = humanHeadJointsOf(measures, head);
    const { pronasale, tragion } = humanHeadLandmarksOf(measures, head, joints);
    // Globe size sets depth and the aperture can set the lateral distance
    // independently on each side. The figure places marks from their midpoint.
    const { left, right } = joints.eyes;
    const forward: number = (left.centre[0] + right.centre[0]) / 2;
    const up: number = (left.centre[1] + right.centre[1]) / 2;
    const lateral: number = (left.centre[2] + right.centre[2]) / 2;
    const place = (
      aside: number,
      [ahead, height]: readonly [number, number],
    ): IHumanFaceMarks["nose"] => ({
      x: (aside - lateral) / 1000,
      y: (height - up) / 1000,
      z: (ahead - forward) / 1000,
    });
    return {
      nose: place(0, pronasale),
      ear: place(humanBitragionBreadth(measures.sex, head) / 2, tragion),
    };
  } catch (error) {
    if (error instanceof TypeError || !(error instanceof Error)) throw error;
    return null;
  }
}
