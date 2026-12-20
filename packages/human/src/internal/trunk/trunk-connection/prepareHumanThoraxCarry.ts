import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import type { AutoMovieHumanPathRuns } from "../../../generation/body/surface/AutoMovieHumanPathRuns";
import { humanSegmentFrameToLocalDirection } from "../../kinematics/segment-frame/humanSegmentFrameToLocalDirection";
import type { IHumanTrunkLengthDeltas } from "../../trunk-connections/trunk-length/IHumanTrunkLengthDeltas";
import { computeHumanTrunkLag } from "../../trunk-connections/trunk-length/computeHumanTrunkLag";

/**
 * Carry a joint or datum in the thorax frame along its own material station.
 *
 * Projecting origin + A q onto the reference tangent t gives the station
 * of the origin plus (A^T t) dot q. The placed thorax already translates
 * by the sum of the pelvis shift and trunk extension. Only the remaining
 * displacement of the material section belongs in the local offset.
 */
export function prepareHumanThoraxCarry(
  reference: IAutoMovieHumanSegmentFrame,
  floor: AutoMovieVector3Tuple,
  tangent: AutoMovieVector3Tuple,
  placed: IAutoMovieHumanSegmentFrame,
  direction: AutoMovieVector3Tuple,
  deltas: IHumanTrunkLengthDeltas,
  map: AutoMovieHumanPathRuns.IMap,
): (local: AutoMovieVector3Tuple) => AutoMovieVector3Tuple {
  const origin: number = AutoMovieGeometrySolidVector.dot(
    AutoMovieGeometrySolidVector.sub(reference.origin, floor),
    tangent,
  );
  const along: AutoMovieVector3Tuple =
    humanSegmentFrameToLocalDirection(reference, tangent);
  const { shift, trunk } = deltas;
  return (local: AutoMovieVector3Tuple): AutoMovieVector3Tuple => {
    const station: number = origin + AutoMovieGeometrySolidVector.dot(along, local);
    const lag: AutoMovieVector3Tuple = computeHumanTrunkLag(
      station,
      map,
      shift,
      trunk,
      direction,
      placed,
    );
    if (!lag.every(Number.isFinite))
      throw new RangeError("Non-finite thorax displacement.");
    return lag[0] === 0 && lag[1] === 0 && lag[2] === 0
      ? local
      : AutoMovieGeometrySolidVector.add(local, lag);
  };
}
