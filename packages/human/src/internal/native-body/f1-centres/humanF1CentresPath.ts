import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanF1Placement,
  IAutoMovieHumanF1SegmentLengths,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";

import { HUMAN_F1_SEGMENT_LENGTHS_F1 } from "../../calibration/f1-segment-lengths/HUMAN_F1_SEGMENT_LENGTHS_F1";
import { humanF1SegmentLengthsChain } from "../../calibration/f1-segment-lengths/humanF1SegmentLengthsChain";
import { humanSegmentFrameToWorld } from "../../kinematics/segment-frame/humanSegmentFrameToWorld";
import { humanF1PlacementFrame } from "../f1-placement/humanF1PlacementFrame";
import { humanF1PlacementFrames } from "../f1-placement/humanF1PlacementFrames";
import { HUMAN_F1_PLACING_PATHS } from "../f1-placing/HUMAN_F1_PLACING_PATHS";
import { HUMAN_F1_SEGMENT_LENGTH_SPEC } from "../f1/HUMAN_F1_SEGMENT_LENGTH_SPEC";
import { prepareHumanSegmentScale } from "../segment-lengths/prepareHumanSegmentScale";
import { prepareHumanAnchoredLocals } from "./prepareHumanAnchoredLocals";
import { humanF1CentresPlaced } from "./humanF1CentresPlaced";

/**
 * A family's path centres at a person, figure frame, mm: each centre of `AutoMovieHumanF1Placing.PATHS` through the person's chain
 * (`AutoMovieHumanF1SegmentLengths.chain`, or the given chain) and pose. With f1's lengths, the stored chain and no pose the stored
 * centres are reproduced bit for bit.
 */
export function humanF1CentresPath(
  family: string,
  fields: IAutoMovieHumanF1SegmentLengths.IFields = HUMAN_F1_SEGMENT_LENGTHS_F1,
  chain?: readonly IAutoMovieHumanSegmentJoint[],
  pose?: IAutoMovieHumanF1Placement.IPose,
): AutoMovieVector3Tuple[] {
  const names: string[] | undefined = HUMAN_F1_PLACING_PATHS[family];
  if (names === undefined) throw new Error("f1 has no path for " + family);
  const scaled: ReturnType<typeof humanF1SegmentLengthsChain> = chain === undefined
    ? humanF1SegmentLengthsChain(fields)
    : {
        chain,
        local: prepareHumanSegmentScale(fields, HUMAN_F1_SEGMENT_LENGTHS_F1, HUMAN_F1_SEGMENT_LENGTH_SPEC).local,
      };
  const frames: IAutoMovieHumanF1Placement.IFrames = humanF1PlacementFrames(
    pose,
    scaled.chain,
  );
  const local: ReturnType<typeof prepareHumanAnchoredLocals> =
    prepareHumanAnchoredLocals(scaled.chain, scaled.local);
  return names.map((name: string): AutoMovieVector3Tuple =>
    humanSegmentFrameToWorld(
      humanF1PlacementFrame(humanF1CentresPlaced(name).frame, frames),
      local(name),
    ),
  );
}
