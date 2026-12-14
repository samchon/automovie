import {
  AutoMovieEngineAnkleDorsiflexion,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMotionSampling,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanFootRotation } from "../foot-support/HumanFootRotation";
import type { IHumanFootHeadingPitch } from "../foot-support/IHumanFootHeadingPitch";
import { WALK_LEG_ANKLE } from "./WALK_LEG_ANKLE";
import { WALK_LEG_PLANTAR } from "./WALK_LEG_PLANTAR";

const SMOOTH_LESSER_PITCH: (a: number, b: number) => number =
  AutoMovieEngineMotionSampling.prepareSmoothMinimum(
    6 * AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE,
  );

/**
 * The unloaded ankle's clamp of a foot's pitch against its shank's lean,
 * under a prepared heading.
 */
export function prepareWalkLegAnkleRangeAt(
  hip: IAutoMovieVector3,
  ankle: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
  direction: IHumanFootHeadingPitch,
  lean: (hip: IAutoMovieVector3, ankle: IAutoMovieVector3) => number,
  smooth: boolean = false,
): IAutoMovieQuaternion {
  const shank: number = lean(hip, ankle);
  const pitch: number = direction.pitch;
  const dorsal: number =
    -shank + AutoMovieEngineAnkleDorsiflexion.unloaded - WALK_LEG_ANKLE;
  const plantar: number = -shank - WALK_LEG_PLANTAR + WALK_LEG_ANKLE;
  const clamped: number = smooth
    ? SMOOTH_LESSER_PITCH(dorsal, -SMOOTH_LESSER_PITCH(-plantar, -pitch))
    : Math.min(dorsal, Math.max(plantar, pitch));
  return clamped === pitch
    ? rotation
    : HumanFootRotation(direction.heading, clamped);
}
