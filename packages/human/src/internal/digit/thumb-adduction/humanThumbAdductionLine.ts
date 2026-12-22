import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanSegmentFrameUnit } from "../../kinematics/segment-frame/humanSegmentFrameUnit";
import { HUMAN_THUMB_ADDUCTION_STEP } from "./HUMAN_THUMB_ADDUCTION_STEP";

/**
 * The thumb's Neutral-0 line at the carpometacarpal joint: the nearest clear
 * candidate to the index line.
 *
 * Neutral-0 measures the thumb from its adducted position, against the hand in
 * the hand's plane and in the plane square to it (DGUV F 4030). A thumb laid
 * exactly along the index metacarpal swings its own skin through the thenar and
 * the palm, so the neutral is the nearest direction to the index metacarpal's
 * at which the thumb's skin past its root stays out of the hand's. The
 * candidates lie on the least turn from the thumb's own direction to the index
 * line, scanned down from the whole turn in steps of
 * {@link HUMAN_THUMB_ADDUCTION_STEP}.
 *
 * @param own The thumb metacarpal's present unit direction, distal.
 * @param index The index metacarpal's unit direction, distal.
 * @param clear Whether the thumb's skin turned rigidly about its joint onto
 *   `along` stays out of the hand's.
 * @returns The first clear candidate with its share of the turn, or the thumb's
 *   own direction at share 0 when none is clear.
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

interface ICandidate {
  /** Share of the turn from the thumb's own direction to the index line. */
  share: number;

  /** The unit direction the thumb would lie along. */
  along: AutoMovieVector3Tuple;
}
