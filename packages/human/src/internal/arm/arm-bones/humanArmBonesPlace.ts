import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanArmBones } from "../IHumanArmBones";
import { HUMAN_ARM_BONES_RADIALE } from "./HUMAN_ARM_BONES_RADIALE";
import { HUMAN_ARM_BONES_STYLION_WRIST } from "./HUMAN_ARM_BONES_STYLION_WRIST";

/**
 * The joints from the shoulder's centre, the bones' directions in the bind and
 * the two lengths. The elbow lies above radiale and the wrist past stylion, both
 * on the line of the forearm.
 *
 * @param shoulder Glenohumeral centre, left frame.
 * @param upper Unit direction of the humerus in the bind.
 * @param lower Unit direction of the forearm in the bind.
 * @param acromionRadiale Acromion-radiale length, mm.
 * @param radialeStylion Radiale-stylion length, mm.
 * @param acromionProjection Actual downward acromion-to-GH projection in the straight measuring convention, mm; independent of the bind humerus direction.
 */
export function humanArmBonesPlace(
  shoulder: AutoMovieVector3Tuple,
  upper: AutoMovieVector3Tuple,
  lower: AutoMovieVector3Tuple,
  acromionRadiale: number,
  radialeStylion: number,
  acromionProjection: number,
): IHumanArmBones.IBones {
  if (acromionRadiale <= 0 || radialeStylion <= 0)
    throw new Error(
      "An arm needs positive acromion-radiale and radiale-stylion lengths",
    );
  const humerus: number =
    acromionRadiale -
      acromionProjection -
      HUMAN_ARM_BONES_RADIALE * acromionRadiale;
  if (humerus <= 0)
    throw new Error(
      "The actual GH projection leaves no positive humerus in the public AR caliper",
    );
  const elbow: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(
    shoulder,
    AutoMovieGeometrySolidVector.scale(upper, humerus),
  );
  const forearm: number =
    HUMAN_ARM_BONES_RADIALE * acromionRadiale +
      radialeStylion +
      HUMAN_ARM_BONES_STYLION_WRIST;
  return {
    shoulder,
    elbow,
    wrist: AutoMovieGeometrySolidVector.add(
      elbow,
      AutoMovieGeometrySolidVector.scale(lower, forearm),
    ),
  };
}
