import { AutoMovieCoreSolidVector } from "@automovie/core";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanF1SegmentLengths,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";

import { HUMAN_F1_SEGMENT_LENGTHS_F1 } from "../../calibration/f1-segment-lengths/HUMAN_F1_SEGMENT_LENGTHS_F1";
import { humanF1SegmentLengthsLocal } from "../../calibration/f1-segment-lengths/humanF1SegmentLengthsLocal";
import { humanF1TrunkLengthLocal } from "../../trunk/f1-trunk-length/humanF1TrunkLengthLocal";
import { HUMAN_F1_PLACING_CHAIN } from "../f1-placing/HUMAN_F1_PLACING_CHAIN";
import { HUMAN_F1_CENTRES_ANCHORS } from "./HUMAN_F1_CENTRES_ANCHORS";
import { humanF1CentresJoint } from "./humanF1CentresJoint";
import { humanF1CentresPlaced } from "./humanF1CentresPlaced";

/**
 * A stored point's local coordinates at a person: spread or scaled with its segment (`AutoMovieHumanF1SegmentLengths.local`), then, for
 * an anchored datum (`ANCHORS`), moved by its joint centre's own move in the frame they share. Any other datum of the thorax rides the
 * trunk's wall (`AutoMovieHumanF1TrunkLength.local`). At f1's lengths and chain the stored coordinates themselves are returned.
 */
export function humanF1CentresLocal(name: string, fields: IAutoMovieHumanF1SegmentLengths.IFields = HUMAN_F1_SEGMENT_LENGTHS_F1, chain: readonly IAutoMovieHumanSegmentJoint[] = HUMAN_F1_PLACING_CHAIN): AutoMovieVector3Tuple {
  const base: AutoMovieVector3Tuple = humanF1SegmentLengthsLocal(fields, name);
  const anchor: string | undefined = HUMAN_F1_CENTRES_ANCHORS[name];
  if (anchor === undefined) return humanF1CentresPlaced(name).frame === "thorax" ? humanF1TrunkLengthLocal(name, base, chain) : base;
  const [own, stored]: IAutoMovieHumanSegmentJoint[] = [
    humanF1CentresJoint(chain, anchor),
    humanF1CentresJoint(HUMAN_F1_PLACING_CHAIN, anchor),
  ];
  if (own!.parent !== humanF1CentresPlaced(name).frame) throw new Error("the anchor " + anchor + " does not stand in the frame of " + name);
  if (own!.offset.every((x: number, k: number): boolean => Object.is(x, stored!.offset[k]))) return base;
  return AutoMovieCoreSolidVector.add(
    base,
    AutoMovieCoreSolidVector.sub(own!.offset, stored!.offset),
  );
}
