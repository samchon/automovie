import type { IAutoMovieHumanF1SegmentLengths } from "@automovie/interface";
import { AutoMovieHumanF1Placing } from "../../../generation/AutoMovieHumanF1Placing";
import { AutoMovieHumanSegmentFrame } from "../../../generation/AutoMovieHumanSegmentFrame";
import { HUMAN_F1_FINGERS, lengthHumanSegmentVector, readHumanF1SegmentJoint } from "../AutoMovieHumanF1SegmentLengthsData";

import { axes } from "./axes";

export function reference(): IAutoMovieHumanF1SegmentLengths.IFields {
  const { hand, foot } = axes();
  const phalanges: Record<string, IAutoMovieHumanF1SegmentLengths.IBones> =
    Object.fromEntries(
      HUMAN_F1_FINGERS.map(
        (digit: string): [string, IAutoMovieHumanF1SegmentLengths.IBones] => {
          const [a, b] =
            digit === "thumb"
              ? ["thumb.proximal", "thumb.distal"]
              : [digit + ".middle", digit + ".distal"];
          return [
            digit,
            [
              lengthHumanSegmentVector(
                readHumanF1SegmentJoint(a!).offset,
              ),
              lengthHumanSegmentVector(
                readHumanF1SegmentJoint(b!).offset,
              ),
              lengthHumanSegmentVector(
                AutoMovieHumanF1Placing.POINTS[digit + "End"]!.local,
              ),
            ],
          ];
        },
      ),
    );
  return {
    upperArm: lengthHumanSegmentVector(
      readHumanF1SegmentJoint("forearm").offset,
    ),
    forearm: lengthHumanSegmentVector(
      readHumanF1SegmentJoint("hand").offset,
    ),
    thigh: lengthHumanSegmentVector(
      readHumanF1SegmentJoint("tibia").offset,
    ),
    shank: lengthHumanSegmentVector(
      readHumanF1SegmentJoint("foot").offset,
    ),
    pelvisToThorax: lengthHumanSegmentVector(
      readHumanF1SegmentJoint("thorax").offset,
    ),
    thoraxToHead: lengthHumanSegmentVector(
      readHumanF1SegmentJoint("head").offset,
    ),
    headHeight: AutoMovieHumanF1Placing.POINTS["axisCrown"]!.local[1]!,
    handLength: AutoMovieHumanSegmentFrame.dot(
      readHumanF1SegmentJoint("middle.proximal").offset,
      hand[0],
    ),
    handBreadth: AutoMovieHumanSegmentFrame.dot(
      AutoMovieHumanSegmentFrame.sub(
        readHumanF1SegmentJoint("index.proximal").offset,
        readHumanF1SegmentJoint("pinky.proximal").offset,
      ),
      hand[1],
    ),
    footLength: AutoMovieHumanSegmentFrame.dot(
      AutoMovieHumanF1Placing.POINTS["footEnd"]!.local,
      foot[0],
    ),
    footBreadth: AutoMovieHumanSegmentFrame.dot(
      AutoMovieHumanSegmentFrame.sub(
        readHumanF1SegmentJoint("bigtoe.proximal").offset,
        readHumanF1SegmentJoint("littletoe.proximal").offset,
      ),
      foot[1],
    ),
    phalanges,
  };
}
