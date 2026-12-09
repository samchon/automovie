import { HUMAN_F1_FINGERS } from "../../calibration/f1-segment-lengths-data/HUMAN_F1_FINGERS";
import { HUMAN_F1_SEGMENT_LENGTHS_TOES } from "../../calibration/f1-segment-lengths/HUMAN_F1_SEGMENT_LENGTHS_TOES";
import { humanSegmentFrameToLocal } from "../../kinematics/segment-frame/humanSegmentFrameToLocal";
import { humanF1PlacementFrame } from "../f1-placement/humanF1PlacementFrame";
import { humanF1PlacementPoint } from "../f1-placement/humanF1PlacementPoint";
import { HUMAN_F1_PLACING_CHAIN } from "../f1-placing/HUMAN_F1_PLACING_CHAIN";
import { HUMAN_F1_PLACING_DIRECTIONS } from "../f1-placing/HUMAN_F1_PLACING_DIRECTIONS";
import { HUMAN_F1_PLACING_POINTS } from "../f1-placing/HUMAN_F1_PLACING_POINTS";
import type { IHumanSegmentLengthSpec } from "../segment-lengths/IHumanSegmentLengthSpec";

/**
 * Pure F1 specimen segment-length reference specification derived from F1's
 * placing chain, datum table, humerus-local shoulder turn, and reference ankle
 * standing height (`Own` single-specimen preset).
 */
export const HUMAN_F1_SEGMENT_LENGTH_SPEC: IHumanSegmentLengthSpec = {
  chain: HUMAN_F1_PLACING_CHAIN,
  points: HUMAN_F1_PLACING_POINTS,
  directions: HUMAN_F1_PLACING_DIRECTIONS,
  fingers: HUMAN_F1_FINGERS,
  toes: HUMAN_F1_SEGMENT_LENGTHS_TOES,
  elbowTurnLocal: humanSegmentFrameToLocal(
    humanF1PlacementFrame("humerus"),
    humanF1PlacementPoint("armTurn"),
  ),
  referenceAnkleHeightMm: humanF1PlacementFrame("foot").origin[1],
};
