import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { AutoMovieHumanF1Placing } from "../../../generation/AutoMovieHumanF1Placing";
import { AutoMovieHumanSegmentFrame } from "../../../generation/AutoMovieHumanSegmentFrame";
import { readHumanF1SegmentJoint } from "../AutoMovieHumanF1SegmentLengthsData";

import type { IAxesResult } from "./IAxesResult";

/*
 * The hand's and the foot's axes in their own frames: the hand along the wrist centre's line to the middle finger's first joint, across
 * from the fifth metacarpal head to the second, square to it; the foot along its path end square to the sole's normal
 * (`leg.fan.up`), across from the fifth toe's first joint to the first, square to both. The limb law's `extremityAxes`.
 */
export function axes(): IAxesResult {
  const handAlong: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.unit(
    readHumanF1SegmentJoint("middle.proximal").offset,
  );
  const handAcross: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.perpendicular(
    AutoMovieHumanSegmentFrame.sub(
      readHumanF1SegmentJoint("index.proximal").offset,
      readHumanF1SegmentJoint("pinky.proximal").offset,
    ),
    handAlong,
  );
  const up: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.unit(
    AutoMovieHumanF1Placing.DIRECTIONS["leg.fan.up"]!.local,
  );
  const footAlong: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.perpendicular(
    AutoMovieHumanF1Placing.POINTS["footEnd"]!.local,
    up,
  );
  const footAcross: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.perpendicular(
    AutoMovieHumanSegmentFrame.perpendicular(
      AutoMovieHumanSegmentFrame.sub(
        readHumanF1SegmentJoint("bigtoe.proximal").offset,
        readHumanF1SegmentJoint("littletoe.proximal").offset,
      ),
      up,
    ),
    footAlong,
  );
  return { hand: [handAlong, handAcross], foot: [footAlong, footAcross] };
}
