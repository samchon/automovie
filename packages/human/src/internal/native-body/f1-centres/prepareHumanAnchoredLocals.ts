import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";

import { prepareHumanF1TrunkCarry } from "../../trunk/f1-trunk-length/prepareHumanF1TrunkCarry";
import { prepareHumanDatumTransport } from "../datum-transport/prepareHumanDatumTransport";
import { HUMAN_F1_PLACING_TABLE } from "../f1/HUMAN_F1_PLACING_TABLE";
import { HUMAN_F1_CENTRES_ANCHORS } from "./HUMAN_F1_CENTRES_ANCHORS";

/** Bind the reference's local points and thoracic wall to the requested chain. */
export function prepareHumanAnchoredLocals(
  chain: readonly IAutoMovieHumanSegmentJoint[],
  local: (name: string) => AutoMovieVector3Tuple,
): (name: string) => AutoMovieVector3Tuple {
  return prepareHumanDatumTransport(
    {
      reference: HUMAN_F1_PLACING_TABLE,
      anchors: HUMAN_F1_CENTRES_ANCHORS,
      wall: { frame: "thorax", prepare: prepareHumanF1TrunkCarry },
    },
    chain,
    local,
  );
}
