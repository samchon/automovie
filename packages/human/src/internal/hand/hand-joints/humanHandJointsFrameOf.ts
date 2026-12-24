import {
  AutoMovieGeometrySolidVector,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_ARM_PRIOR_PRIOR } from "../../arm/arm-prior/HUMAN_ARM_PRIOR_PRIOR";
import type { IHumanHandFrame } from "../IHumanHandFrame";
import { humanHandVectorAcross } from "../hand-vector/humanHandVectorAcross";

/**
 * The hand's frame on its knuckles, the frame the posture was read in:
 * along from the wrist centre to knuckle III, across from knuckle V toward
 * II square to it, and palmar square to both.
 */
export function humanHandJointsFrameOf(
  crease: AutoMovieVector3Tuple,
  mcps: readonly AutoMovieVector3Tuple[],
): IHumanHandFrame {
  const along: AutoMovieVector3Tuple = AutoMovieGeometryVector3.normalizeTuple(
    AutoMovieGeometrySolidVector.sub(mcps[2]!, crease),
  );
  const across_: AutoMovieVector3Tuple = humanHandVectorAcross(
    AutoMovieGeometrySolidVector.sub(mcps[1]!, mcps[4]!),
    along,
  );
  const palmar: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(
    across_,
    along,
  );
  return {
    along,
    across: across_,
    palmar:
      AutoMovieGeometrySolidVector.dot(palmar, [
        ...HUMAN_ARM_PRIOR_PRIOR.hand.through,
      ]) >= 0
        ? palmar
        : AutoMovieGeometrySolidVector.scale(palmar, -1),
  };
}
