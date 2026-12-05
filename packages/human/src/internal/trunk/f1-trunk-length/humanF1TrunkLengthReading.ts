import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieHumanF1Placement } from "@automovie/interface";
import type { IHumanF1TrunkLengthReading } from "./IHumanF1TrunkLengthReading";
import { humanF1PlacementFrame } from "../../native-body/f1-placement/humanF1PlacementFrame";
import { humanF1PlacementPoint } from "../../native-body/f1-placement/humanF1PlacementPoint";
import { HUMAN_F1_TRUNK_LENGTH_BITRAGION } from "./HUMAN_F1_TRUNK_LENGTH_BITRAGION";
import { HUMAN_F1_TRUNK_LENGTH_END } from "./HUMAN_F1_TRUNK_LENGTH_END";
import { HUMAN_F1_TRUNK_LENGTH_HIP } from "./HUMAN_F1_TRUNK_LENGTH_HIP";
import { HUMAN_F1_TRUNK_LENGTH_RUN } from "./HUMAN_F1_TRUNK_LENGTH_RUN";
import { HUMAN_F1_TRUNK_LENGTH_SUPRASTERNALE } from "./HUMAN_F1_TRUNK_LENGTH_SUPRASTERNALE";
import { humanPathRunsLength } from "../../kinematics/path-runs/humanPathRunsLength";
import { humanSegmentFrameUnit } from "../../kinematics/segment-frame/humanSegmentFrameUnit";


/**
 * The person's trunk path read from the person's frames.
 */
export function humanF1TrunkLengthReading(
  frames: IAutoMovieHumanF1Placement.IFrames,
  vertex?: AutoMovieVector3Tuple,
): IHumanF1TrunkLengthReading {
  const floor: AutoMovieVector3Tuple = humanF1PlacementPoint(
    "axisFloor",
    frames,
  );
  const crown: AutoMovieVector3Tuple =
    vertex ?? humanF1PlacementPoint("axisCrown", frames);
  const tangent: AutoMovieVector3Tuple = humanSegmentFrameUnit(
    AutoMovieEngineSolidVector.sub(crown, floor),
  );
  function station(p: AutoMovieVector3Tuple): number {
    return AutoMovieEngineSolidVector.dot(
      AutoMovieEngineSolidVector.sub(p, floor),
      tangent,
    );
  }
  const hip: number = station(
    humanF1PlacementFrame("pelvis", frames).origin,
  );
  const suprasternale: number = station(
    humanF1PlacementFrame("thorax", frames).origin,
  );
  const bitragion: number = station(
    humanF1PlacementFrame("head", frames).origin,
  );
  const end: number = humanPathRunsLength([floor, crown]);
  return {
    tangent,
    end,
    hip,
    suprasternale,
    shift: hip - HUMAN_F1_TRUNK_LENGTH_HIP,
    trunk: suprasternale - hip - HUMAN_F1_TRUNK_LENGTH_RUN,
    neck: bitragion - suprasternale - (HUMAN_F1_TRUNK_LENGTH_BITRAGION - HUMAN_F1_TRUNK_LENGTH_SUPRASTERNALE),
    head: end - bitragion - (HUMAN_F1_TRUNK_LENGTH_END - HUMAN_F1_TRUNK_LENGTH_BITRAGION),
  };
}
