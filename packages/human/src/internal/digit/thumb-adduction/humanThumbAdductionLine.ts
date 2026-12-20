import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { AutoMovieHumanThumbAdduction } from "../../../generation/hand/finger/AutoMovieHumanThumbAdduction";
import { humanSegmentFrameUnit } from "../../kinematics/segment-frame/humanSegmentFrameUnit";
import { HUMAN_THUMB_ADDUCTION_STEP } from "./HUMAN_THUMB_ADDUCTION_STEP";

/**
 * The nearest clear candidate to the index line.
 *
 * @param own The thumb metacarpal's present unit direction, distal.
 * @param index The index metacarpal's unit direction, distal.
 * @param clear Whether the thumb's skin turned rigidly about its joint onto
 *   `along` stays out of the hand's.
 * @returns The first clear candidate, or the thumb's own direction at share 0
 *   when none is clear.
 */
export function humanThumbAdductionLine(
  own: AutoMovieVector3Tuple,
  index: AutoMovieVector3Tuple,
  clear: (along: AutoMovieVector3Tuple) => boolean,
): ICandidate {
  const steps: number = Math.round(1 / HUMAN_THUMB_ADDUCTION_STEP);
  for (let k: number = steps; k > 0; k--) {
    const share: number = k / steps;
    const along: AutoMovieVector3Tuple = humanSegmentFrameUnit(
      AutoMovieGeometrySolidVector.add(
        AutoMovieGeometrySolidVector.scale(own, 1 - share),
        AutoMovieGeometrySolidVector.scale(index, share),
      ),
    );
    if (clear(along)) return { share, along };
  }
  return { share: 0, along: own };
}

type ICandidate = AutoMovieHumanThumbAdduction.ICandidate;
