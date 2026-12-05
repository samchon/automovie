import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import { HUMAN_FOOT_ROTATION_HEADING } from "./HUMAN_FOOT_ROTATION_HEADING";
import { HUMAN_FOOT_ROTATION_PITCH } from "./HUMAN_FOOT_ROTATION_PITCH";
import { HUMAN_FOOT_ROTATION_ROLL } from "./HUMAN_FOOT_ROTATION_ROLL";

/**
 * Prepare a fixed heading and roll for repeated pitch queries.
 * Parameter heading: Fixed degrees about +Y.
 * Parameter roll: Fixed degrees about the foot's forward axis.
 * Returns: A reader of toes-up pitch in degrees with the raw rotation's
 * result.
 *
 * The prefix stays unnormalized until the varying negative pitch is
 * multiplied into it. Changing heading or roll requires a new reader; each
 * pitch evaluates its actual trigonometry, product and normalization and
 * returns a fresh quaternion. The owning rocker releases this private
 * prefix/closure without retaining queried angles or completed rotations.
 */
export function prepareHumanFootRotation(
  heading: number,
  roll: number,
): (pitch: number) => IAutoMovieQuaternion {
  const prefix: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    HUMAN_FOOT_ROTATION_HEADING(heading),
    HUMAN_FOOT_ROTATION_ROLL(roll),
  );
  return (pitch: number): IAutoMovieQuaternion =>
    AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(
        prefix,
        HUMAN_FOOT_ROTATION_PITCH(-pitch),
      ),
    );
}
