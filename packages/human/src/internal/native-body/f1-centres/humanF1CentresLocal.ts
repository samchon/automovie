import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";

import { humanF1SegmentLengthsLocal } from "../../calibration/f1-segment-lengths/humanF1SegmentLengthsLocal";
import type {
  IAutoMovieHumanF1SegmentLengths,
} from "../f1-contracts/IAutoMovieHumanF1SegmentLengths";
import { prepareHumanAnchoredLocals } from "./prepareHumanAnchoredLocals";

/**
 * A stored point's local coordinates at a person: spread or scaled with its segment (`AutoMovieHumanF1SegmentLengths.local`), then, for
 * an anchored datum (`ANCHORS`), moved by its joint centre's own move in the frame they share. Any other datum of the thorax rides the
 * trunk's wall (`AutoMovieHumanF1TrunkLength.local`). At f1's lengths and chain the stored coordinates themselves are returned.
 */
export function humanF1CentresLocal(
  name: string,
  fields: IAutoMovieHumanF1SegmentLengths.IFields,
  chain: readonly IAutoMovieHumanSegmentJoint[],
): AutoMovieVector3Tuple {
  return prepareHumanAnchoredLocals(
    chain,
    (key: string): AutoMovieVector3Tuple => humanF1SegmentLengthsLocal(fields, key),
  )(name);
}
