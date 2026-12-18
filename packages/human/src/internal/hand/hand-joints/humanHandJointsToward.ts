import {
  AutoMovieCoreSolidVector,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHandFrame,
} from "@automovie/interface";

/**
 * A unit direction turned from the hand's axis across the hand toward the
 * thumb's side, then toward the palm.
 *
 * @param frame The hand's frame.
 * @param spread Turn across the hand, degrees.
 * @param flexion Turn toward the palm, degrees.
 */
export function humanHandJointsToward(
  frame: IAutoMovieHumanHandFrame,
  spread: number,
  flexion: number,
): AutoMovieVector3Tuple {
  const across: number = (spread * Math.PI) / 180;
  const down: number = (flexion * Math.PI) / 180;
  const level: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.add(
    AutoMovieCoreSolidVector.scale(frame.along, Math.cos(across)),
    AutoMovieCoreSolidVector.scale(frame.across, Math.sin(across)),
  );
  return AutoMovieCoreVector3.normalizeTuple(
    AutoMovieCoreSolidVector.add(
      AutoMovieCoreSolidVector.scale(level, Math.cos(down)),
      AutoMovieCoreSolidVector.scale(frame.palmar, Math.sin(down)),
    ),
  );
}
