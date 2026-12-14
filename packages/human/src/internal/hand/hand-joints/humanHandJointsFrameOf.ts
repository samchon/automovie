import {
  AutoMovieCoreSolidVector,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHandFrame,
} from "@automovie/interface";

import { HUMAN_ARM_PRIOR_PRIOR } from "../../arm/arm-prior/HUMAN_ARM_PRIOR_PRIOR";
import { humanHandVectorAcross } from "../hand-vector/humanHandVectorAcross";

/**
 * The hand's frame on its knuckles, the frame the posture was read in:
 * along from the wrist centre to knuckle III, across from knuckle V toward
 * II square to it, and palmar square to both.
 */
export function humanHandJointsFrameOf(
  crease: AutoMovieVector3Tuple,
  mcps: readonly AutoMovieVector3Tuple[],
): IAutoMovieHumanHandFrame {
  const along: AutoMovieVector3Tuple = AutoMovieCoreVector3.normalizeTuple(
    AutoMovieCoreSolidVector.sub(mcps[2]!, crease),
  );
  const across_: AutoMovieVector3Tuple = humanHandVectorAcross(
    AutoMovieCoreSolidVector.sub(mcps[1]!, mcps[4]!),
    along,
  );
  const palmar: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.cross(
    across_,
    along,
  );
  return {
    along,
    across: across_,
    palmar:
      AutoMovieCoreSolidVector.dot(palmar, [
        ...HUMAN_ARM_PRIOR_PRIOR.hand.through,
      ]) >= 0
        ? palmar
        : AutoMovieCoreSolidVector.scale(palmar, -1),
  };
}
