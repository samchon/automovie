import {
  AutoMovieEngineSolidVector,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_ARM_PRIOR_PRIOR } from "../../arm/arm-prior/HUMAN_ARM_PRIOR_PRIOR";

/**
 * Phase on the hand's star of the arm's phase zero. The tube's phase runs from
 * across the hand toward its back, the star's the other way.
 */
export function humanHandFormOmega(): number {
  const t: AutoMovieVector3Tuple = AutoMovieEngineVector3.normalizeTuple([
    HUMAN_ARM_PRIOR_PRIOR.arm.lower[0]!,
    HUMAN_ARM_PRIOR_PRIOR.arm.lower[1]!,
    HUMAN_ARM_PRIOR_PRIOR.arm.lower[2]!,
  ]);
  const seed: AutoMovieVector3Tuple = [1, 0, 0];
  const k: number = AutoMovieEngineSolidVector.dot(seed, t);
  const f: AutoMovieVector3Tuple = AutoMovieEngineVector3.normalizeTuple([
    seed[0] - k * t[0],
    seed[1] - k * t[1],
    seed[2] - k * t[2],
  ]);
  return (
    Math.atan2(
      AutoMovieEngineSolidVector.dot(f, [
        ...HUMAN_ARM_PRIOR_PRIOR.hand.through,
      ]),
      AutoMovieEngineSolidVector.dot(f, [
        ...HUMAN_ARM_PRIOR_PRIOR.hand.across,
      ]),
    ) - HUMAN_ARM_PRIOR_PRIOR.arm.phase
  );
}
