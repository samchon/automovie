import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanSegmentFramePerpendicular } from "../../kinematics/segment-frame/humanSegmentFramePerpendicular";
import { humanSegmentFrameUnit } from "../../kinematics/segment-frame/humanSegmentFrameUnit";
import { humanF1CentresJoint } from "../../native-body/f1-centres/humanF1CentresJoint";
import { HUMAN_F1_PLACING_CHAIN } from "../../native-body/f1-placing/HUMAN_F1_PLACING_CHAIN";
import { HUMAN_F1_PLACING_DIRECTIONS } from "../../native-body/f1-placing/HUMAN_F1_PLACING_DIRECTIONS";
import { HUMAN_F1_PLACING_POINTS } from "../../native-body/f1-placing/HUMAN_F1_PLACING_POINTS";
import type { IHumanF1SegmentLengthsAxesResult } from "./IHumanF1SegmentLengthsAxesResult";

/**
 * The hand's and the foot's axes in their own frames: the hand along the wrist centre's line to the middle finger's first joint, across
 * from the fifth metacarpal head to the second, square to it; the foot along its path end square to the sole's normal
 * (`leg.fan.up`), across from the fifth toe's first joint to the first, square to both. The limb law's `extremityAxes`.
 */
export function humanF1SegmentLengthsAxes(): IHumanF1SegmentLengthsAxesResult {
  const handAlong: AutoMovieVector3Tuple = humanSegmentFrameUnit(
    humanF1CentresJoint(HUMAN_F1_PLACING_CHAIN, "middle.proximal").offset,
  );
  const handAcross: AutoMovieVector3Tuple = humanSegmentFramePerpendicular(
    AutoMovieEngineSolidVector.sub(
      humanF1CentresJoint(HUMAN_F1_PLACING_CHAIN, "index.proximal").offset,
      humanF1CentresJoint(HUMAN_F1_PLACING_CHAIN, "pinky.proximal").offset,
    ),
    handAlong,
  );
  const up: AutoMovieVector3Tuple = humanSegmentFrameUnit(
    HUMAN_F1_PLACING_DIRECTIONS["leg.fan.up"]!.local,
  );
  const footAlong: AutoMovieVector3Tuple = humanSegmentFramePerpendicular(
    HUMAN_F1_PLACING_POINTS["footEnd"]!.local,
    up,
  );
  const footAcross: AutoMovieVector3Tuple = humanSegmentFramePerpendicular(
    humanSegmentFramePerpendicular(
      AutoMovieEngineSolidVector.sub(
        humanF1CentresJoint(HUMAN_F1_PLACING_CHAIN, "bigtoe.proximal").offset,
        humanF1CentresJoint(HUMAN_F1_PLACING_CHAIN, "littletoe.proximal").offset,
      ),
      up,
    ),
    footAlong,
  );
  return { hand: [handAlong, handAcross], foot: [footAlong, footAcross] };
}
