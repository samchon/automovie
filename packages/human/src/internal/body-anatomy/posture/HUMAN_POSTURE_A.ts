import { AutoMovieGeometryMath } from "@automovie/geometry";

import { HUMAN_POSTURE_A_HAND } from "./HUMAN_POSTURE_A_HAND";
import type { IHumanPosture } from "./IHumanPosture";

/**
 * The A-pose, the default.
 *
 * Own: the arm halves the angle between hanging and level, which opens the armpit and keeps the elbow
 * low, and the elbow halves the one between straight and square, so that both joints are drawn near the
 * middle of their use.
 *
 * Source: the legs lean outward as those of SOMA-X's template rig do,
 * (0.15674 - 0.10007) / (0.91526 - 0.07203) from its `LeftLeg` to its `LeftFoot`.
 *
 * @reference [SOMA-X](https://github.com/NVlabs/SOMA-X): its template rig
 */
export const HUMAN_POSTURE_A: IHumanPosture = {
  shoulderAbduction: 45,
  elbowFlexion: 45,
  hipAbduction: AutoMovieGeometryMath.atan2(0.06721, 1) * 180 / Math.PI,
  ...HUMAN_POSTURE_A_HAND,
};
