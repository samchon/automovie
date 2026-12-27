import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySolidVector,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHandFrame } from "../IHumanHandFrame";

/**
 * A unit direction turned from the hand's axis across the hand toward the
 * thumb's side, then toward the palm.
 *
 * @param frame The hand's frame.
 * @param spread Turn across the hand, degrees.
 * @param flexion Turn toward the palm, degrees.
 */
export function humanHandJointsToward(
  frame: IHumanHandFrame,
  spread: number,
  flexion: number,
): AutoMovieVector3Tuple {
  const across: number = (spread * Math.PI) / 180;
  const down: number = (flexion * Math.PI) / 180;
  const level: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(
    AutoMovieGeometrySolidVector.scale(
      frame.along,
      AutoMovieGeometryMath.cos(across),
    ),
    AutoMovieGeometrySolidVector.scale(
      frame.across,
      AutoMovieGeometryMath.sin(across),
    ),
  );
  return AutoMovieGeometryVector3.normalizeTuple(
    AutoMovieGeometrySolidVector.add(
      AutoMovieGeometrySolidVector.scale(level, AutoMovieGeometryMath.cos(down)),
      AutoMovieGeometrySolidVector.scale(
        frame.palmar,
        AutoMovieGeometryMath.sin(down),
      ),
    ),
  );
}
