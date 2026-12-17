import { HUMAN_F1_PLACEMENT_ARTICULATED } from "../f1-placement/HUMAN_F1_PLACEMENT_ARTICULATED";
import { HUMAN_F1_PLACING_POINTS } from "../f1-placing/HUMAN_F1_PLACING_POINTS";
import { prepareHumanPathJoints } from "../placement/prepareHumanPathJoints";
import { HUMAN_F1_CENTRES_ANCHORS } from "./HUMAN_F1_CENTRES_ANCHORS";

/** Reference centreline shared by path measurements and the bind capsules. */
export const humanF1CentresBones: (path: readonly string[]) => string[] =
  prepareHumanPathJoints(
    HUMAN_F1_PLACING_POINTS,
    HUMAN_F1_CENTRES_ANCHORS,
    HUMAN_F1_PLACEMENT_ARTICULATED,
  );
