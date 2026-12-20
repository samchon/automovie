import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanPathRunsLength } from "../../kinematics/path-runs/humanPathRunsLength";
import { humanSegmentFrameUnit } from "../../kinematics/segment-frame/humanSegmentFrameUnit";
import type { IHumanTrunkAxis } from "./IHumanTrunkAxis";

/**
 * Orthogonally project the three skeletal origins onto the directed trunk
 * path. Transverse offsets do not lengthen the material axis.
 */
export function measureHumanTrunkAxis(
  floor: AutoMovieVector3Tuple,
  crown: AutoMovieVector3Tuple,
  pelvis: AutoMovieVector3Tuple,
  thorax: AutoMovieVector3Tuple,
  head: AutoMovieVector3Tuple,
): IHumanTrunkAxis {
  const tangent: AutoMovieVector3Tuple = humanSegmentFrameUnit(
    AutoMovieGeometrySolidVector.sub(crown, floor),
  );
  function station(point: AutoMovieVector3Tuple): number {
    return AutoMovieGeometrySolidVector.dot(
      AutoMovieGeometrySolidVector.sub(point, floor),
      tangent,
    );
  }
  const hipStationMm: number = station(pelvis);
  const suprasternaleStationMm: number = station(thorax);
  const bitragionStationMm: number = station(head);
  const endStationMm: number = humanPathRunsLength([floor, crown]);
  if (
    !(
      Number.isFinite(hipStationMm) &&
      hipStationMm < suprasternaleStationMm &&
      suprasternaleStationMm < bitragionStationMm &&
      bitragionStationMm < endStationMm &&
      Number.isFinite(endStationMm)
    )
  )
    throw new RangeError("Invalid order of projected trunk landmarks.");
  return {
    tangent,
    hipStationMm,
    suprasternaleStationMm,
    bitragionStationMm,
    endStationMm,
  };
}
