import { AutoMovieEngineSolidVector } from "@automovie/engine";
import { humanF1PlacementFrame } from "../../native-body/f1-placement/humanF1PlacementFrame";
import { HUMAN_F1_TRUNK_LENGTH_FLOOR } from "./HUMAN_F1_TRUNK_LENGTH_FLOOR";
import { HUMAN_F1_TRUNK_LENGTH_TANGENT } from "./HUMAN_F1_TRUNK_LENGTH_TANGENT";


/** F1's station of the bitragion midpoint (the head's origin), mm. */
export const HUMAN_F1_TRUNK_LENGTH_BITRAGION: number = AutoMovieEngineSolidVector.dot(
  AutoMovieEngineSolidVector.sub(
    humanF1PlacementFrame("head").origin,
    HUMAN_F1_TRUNK_LENGTH_FLOOR,
  ),
  HUMAN_F1_TRUNK_LENGTH_TANGENT,
);
