import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { AutoMovieHumanSkinDatum } from "../../../generation/body/surface/AutoMovieHumanSkinDatum";
import { mapHumanSkinOrBoneDatum } from "../datum-transport/mapHumanSkinOrBoneDatum";
import { HUMAN_F1_DATUMS_SKIN } from "./HUMAN_F1_DATUMS_SKIN";

/** Map a stored F1 datum according to its declared skin-vs-bone class. */
export function humanF1DatumsPoint(
  name: string,
  placed: AutoMovieVector3Tuple,
  wall: AutoMovieHumanSkinDatum.IWall,
): AutoMovieVector3Tuple {
  return mapHumanSkinOrBoneDatum(name, placed, wall, HUMAN_F1_DATUMS_SKIN);
}
