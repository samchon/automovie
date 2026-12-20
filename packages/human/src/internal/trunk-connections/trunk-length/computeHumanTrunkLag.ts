import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import type { AutoMovieHumanPathRuns } from "../../../generation/body/surface/AutoMovieHumanPathRuns";
import { humanSegmentFrameToLocalDirection } from "../../kinematics/segment-frame/humanSegmentFrameToLocalDirection";

/**
 * Compute the local thorax-frame axial lag vector for a point carried below
 * suprasternale when the trunk stretches by `(shiftDeltaMm, trunkDeltaMm)`
 * under material station map `map` (`Derived`).
 *
 * Mathematical basis:
 * - A rigid thorax child moves by `shiftDeltaMm + trunkDeltaMm` with
 *   suprasternale, whereas the trunk wall at reference station `s` moves by
 *   `map(s) - s`. Adding `(map(s) - s - (shiftDeltaMm + trunkDeltaMm)) * tangent`
 *   in the thorax frame keeps joint centres and thorax datums anchored on
 *   their local wall stations.
 */
export function computeHumanTrunkLag(
  referenceStationMm: number,
  map: AutoMovieHumanPathRuns.IMap,
  shiftDeltaMm: number,
  trunkDeltaMm: number,
  personPathTangent: Readonly<AutoMovieVector3Tuple>,
  personThoraxFrame: IAutoMovieHumanSegmentFrame,
): AutoMovieVector3Tuple {
  const short: number =
    map(referenceStationMm) -
    referenceStationMm -
    (shiftDeltaMm + trunkDeltaMm);
  return humanSegmentFrameToLocalDirection(
    personThoraxFrame,
    AutoMovieGeometrySolidVector.scale(
      [personPathTangent[0], personPathTangent[1], personPathTangent[2]],
      short,
    ),
  );
}
