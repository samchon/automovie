import type { AutoMovieHumanPathRuns } from "../../../generation/body/surface/AutoMovieHumanPathRuns";
import { HUMAN_F1_TRUNK_LENGTH_PARAMS } from "../../../generation/f1/HUMAN_F1_TRUNK_LENGTH_PARAMS";
import { invertHumanTrunkLengthMap } from "../../trunk-connections/trunk-length/invertHumanTrunkLengthMap";

/**
 * Invert F1's trunk material station map by delegating to
 * `invertHumanTrunkLengthMap`.
 */
export function humanF1TrunkLengthPreimage(
  m: AutoMovieHumanPathRuns.IMap,
  station: number,
): number {
  return invertHumanTrunkLengthMap(
    m,
    station,
    HUMAN_F1_TRUNK_LENGTH_PARAMS.endStationMm,
  );
}
