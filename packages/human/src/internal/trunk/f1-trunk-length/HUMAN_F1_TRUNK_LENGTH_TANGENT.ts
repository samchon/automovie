import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanSegmentFrameUnit } from "../../kinematics/segment-frame/humanSegmentFrameUnit";
import { humanF1PlacementPoint } from "../../native-body/f1-placement/humanF1PlacementPoint";
import { HUMAN_F1_TRUNK_LENGTH_FLOOR } from "./HUMAN_F1_TRUNK_LENGTH_FLOOR";

/** Unit tangent from F1's trunk floor to its crown axis point. */
export const HUMAN_F1_TRUNK_LENGTH_TANGENT: AutoMovieVector3Tuple = humanSegmentFrameUnit(
  AutoMovieGeometrySolidVector.sub(
    humanF1PlacementPoint("axisCrown"),
    HUMAN_F1_TRUNK_LENGTH_FLOOR,
  ),
);
