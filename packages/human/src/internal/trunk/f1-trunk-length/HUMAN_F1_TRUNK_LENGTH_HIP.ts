import { AutoMovieCoreSolidVector } from "@automovie/core";

import { humanF1PlacementFrame } from "../../native-body/f1-placement/humanF1PlacementFrame";
import { HUMAN_F1_TRUNK_LENGTH_FLOOR } from "./HUMAN_F1_TRUNK_LENGTH_FLOOR";
import { HUMAN_F1_TRUNK_LENGTH_TANGENT } from "./HUMAN_F1_TRUNK_LENGTH_TANGENT";

/**
 * F1's station of the hip centres' midpoint (the pelvis's origin) on the
 * trunk path, mm.
 */
export const HUMAN_F1_TRUNK_LENGTH_HIP: number = AutoMovieCoreSolidVector.dot(
  AutoMovieCoreSolidVector.sub(
    humanF1PlacementFrame("pelvis").origin,
    HUMAN_F1_TRUNK_LENGTH_FLOOR,
  ),
  HUMAN_F1_TRUNK_LENGTH_TANGENT,
);
