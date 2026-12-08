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
import { humanF1CentresLocal } from "./humanF1CentresLocal";
import { humanF1CentresPlaced } from "./humanF1CentresPlaced";

/**
 * A family's path centres at a person, figure frame, mm: each centre of `AutoMovieHumanF1Placing.PATHS` through the person's chain
 * (`AutoMovieHumanF1SegmentLengths.chain`, or the given chain) and pose. With f1's lengths, the stored chain and no pose the stored
 * centres are reproduced bit for bit.
 *
 * @evidence contracts/development/implementation.md#principled-implementation `o + A q` of each centre's local coordinates in its segment's frame, the placing table's own definition, on the chain the lengths make.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One chain, one frame map, one point per centre.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts A family the table has no path for is refused; no centre is interpolated.
 * @evidence contracts/development/implementation.md#efficient-algorithms One chain composition and constant work per centre.
 * @evidence contracts/development/implementation.md#reuse-equivalent-work f1 borrows the reference frames through `AutoMovieHumanF1Placement.frames`.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returns fresh points.
 */
export function humanF1CentresPath(
  family: string,
  fields: IAutoMovieHumanF1SegmentLengths.IFields = HUMAN_F1_SEGMENT_LENGTHS_F1,
  chain: readonly IAutoMovieHumanSegmentJoint[] = humanF1SegmentLengthsChain(
    fields,
  ),
  pose?: IAutoMovieHumanF1Placement.IPose,
): AutoMovieVector3Tuple[] {
  const names: string[] | undefined = HUMAN_F1_PLACING_PATHS[family];
  if (names === undefined) throw new Error("f1 has no path for " + family);
  const frames: IAutoMovieHumanF1Placement.IFrames = humanF1PlacementFrames(
    pose,
    chain,
  );
  return names.map((name: string): AutoMovieVector3Tuple =>
    humanSegmentFrameToWorld(
      humanF1PlacementFrame(humanF1CentresPlaced(name).frame, frames),
      humanF1CentresLocal(name, fields, chain),
    ),
  );
}
