import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanF1Placement,
} from "@automovie/interface";

import { HUMAN_F1_TRUNK_LENGTH_PARAMS } from "../../native-body/f1/HUMAN_F1_TRUNK_LENGTH_PARAMS";
import { humanF1PlacementFrame } from "../../native-body/f1-placement/humanF1PlacementFrame";
import { humanF1PlacementPoint } from "../../native-body/f1-placement/humanF1PlacementPoint";
import type { IHumanTrunkAxis } from "../../trunk-connections/trunk-length/IHumanTrunkAxis";
import type { IHumanTrunkLengthParams } from "../../trunk-connections/trunk-length/IHumanTrunkLengthParams";
import { measureHumanTrunkAxis } from "../../trunk-connections/trunk-length/measureHumanTrunkAxis";
import { measureHumanTrunkLengthDeltas } from "../../trunk-connections/trunk-length/measureHumanTrunkLengthDeltas";
import type { IHumanF1TrunkLengthReading } from "./IHumanF1TrunkLengthReading";

/** Measure the placed skeleton against the map's own reference stations. */
export function humanF1TrunkLengthReading(
  frames: IAutoMovieHumanF1Placement.IFrames,
  vertex?: AutoMovieVector3Tuple,
  reference: IHumanTrunkLengthParams = HUMAN_F1_TRUNK_LENGTH_PARAMS,
): IHumanF1TrunkLengthReading {
  const axis: IHumanTrunkAxis = measureHumanTrunkAxis(
    humanF1PlacementPoint("axisFloor", frames),
    vertex ?? humanF1PlacementPoint("axisCrown", frames),
    humanF1PlacementFrame("pelvis", frames).origin,
    humanF1PlacementFrame("thorax", frames).origin,
    humanF1PlacementFrame("head", frames).origin,
  );
  return {
    tangent: axis.tangent,
    ...measureHumanTrunkLengthDeltas(axis, reference),
  };
}
