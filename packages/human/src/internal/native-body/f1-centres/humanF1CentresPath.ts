import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";

import { HUMAN_F1_SEGMENT_LENGTHS_F1 } from "../../calibration/f1-segment-lengths/HUMAN_F1_SEGMENT_LENGTHS_F1";
import type { IAutoMovieHumanF1Placement } from "../f1-contracts/IAutoMovieHumanF1Placement";
import type {
  IAutoMovieHumanF1SegmentLengths,
} from "../f1-contracts/IAutoMovieHumanF1SegmentLengths";
import { humanF1PlacementFrames } from "../f1-placement/humanF1PlacementFrames";
import { HUMAN_F1_PLACING_TABLE } from "../f1/HUMAN_F1_PLACING_TABLE";
import { HUMAN_F1_SEGMENT_LENGTH_SPEC } from "../f1/HUMAN_F1_SEGMENT_LENGTH_SPEC";
import { resolveHumanPlacementPath } from "../placement/resolveHumanPlacementPath";
import { prepareHumanSegmentScale } from "../segment-lengths/prepareHumanSegmentScale";
import { prepareHumanAnchoredLocals } from "./prepareHumanAnchoredLocals";

/**
 * A family's path centres at a person, figure frame, mm: each centre of `AutoMovieHumanF1Placing.PATHS` through the person's chain
 * and pose. With f1's lengths, the stored chain and no pose the stored
 * centres are reproduced bit for bit.
 */
export function humanF1CentresPath(
  family: string,
  fields: IAutoMovieHumanF1SegmentLengths.IFields,
  chain: readonly IAutoMovieHumanSegmentJoint[],
  pose?: IAutoMovieHumanF1Placement.IPose,
): AutoMovieVector3Tuple[] {
  if (HUMAN_F1_PLACING_TABLE.paths[family] === undefined)
    throw new Error("f1 has no path for " + family);
  const scaled: ReturnType<typeof prepareHumanSegmentScale> =
    prepareHumanSegmentScale(
      fields,
      HUMAN_F1_SEGMENT_LENGTHS_F1,
      HUMAN_F1_SEGMENT_LENGTH_SPEC,
    );
  const frames: IAutoMovieHumanF1Placement.IFrames = humanF1PlacementFrames(
    pose,
    chain,
  );
  const local: ReturnType<typeof prepareHumanAnchoredLocals> =
    prepareHumanAnchoredLocals(chain, scaled.local);
  return resolveHumanPlacementPath(
    HUMAN_F1_PLACING_TABLE,
    family,
    frames,
    local,
  );
}
