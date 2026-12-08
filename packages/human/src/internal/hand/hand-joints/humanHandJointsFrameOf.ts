import {
  AutoMovieEngineSolidVector,
  AutoMovieEngineVector3,
} from "@automovie/engine";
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
  const along: AutoMovieVector3Tuple = AutoMovieEngineVector3.normalizeTuple(
    AutoMovieEngineSolidVector.sub(mcps[2]!, crease),
  );
  const across_: AutoMovieVector3Tuple = humanHandVectorAcross(
    AutoMovieEngineSolidVector.sub(mcps[1]!, mcps[4]!),
    along,
  );
  const palmar: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.cross(
    across_,
    along,
  );
  return {
    along,
    across: across_,
    palmar:
      AutoMovieEngineSolidVector.dot(palmar, [
        ...HUMAN_ARM_PRIOR_PRIOR.hand.through,
      ]) >= 0
        ? palmar
        : AutoMovieEngineSolidVector.scale(palmar, -1),
  };
}
