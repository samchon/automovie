import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type {
  IAutoMovieHumanF1Placement,
} from "../../native-body/f1-contracts/IAutoMovieHumanF1Placement";
import { HUMAN_F1_PLACING_TABLE } from "../../native-body/f1/HUMAN_F1_PLACING_TABLE";
import { HUMAN_F1_TRUNK_LENGTH_PARAMS } from "../../native-body/f1/HUMAN_F1_TRUNK_LENGTH_PARAMS";
import type { IHumanPlacingTable } from "../../native-body/placement/IHumanPlacingTable";
import { resolveHumanPlacementFrame } from "../../native-body/placement/resolveHumanPlacementFrame";
import { resolveHumanPlacementPoint } from "../../native-body/placement/resolveHumanPlacementPoint";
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
  placing: IHumanPlacingTable = HUMAN_F1_PLACING_TABLE,
): IHumanF1TrunkLengthReading {
  const axis: IHumanTrunkAxis = measureHumanTrunkAxis(
    resolveHumanPlacementPoint(placing, "axisFloor", frames),
    vertex ?? resolveHumanPlacementPoint(placing, "axisCrown", frames),
    resolveHumanPlacementFrame("pelvis", frames).origin,
    resolveHumanPlacementFrame("thorax", frames).origin,
    resolveHumanPlacementFrame("head", frames).origin,
  );
  return {
    tangent: axis.tangent,
    ...measureHumanTrunkLengthDeltas(axis, reference),
  };
}
