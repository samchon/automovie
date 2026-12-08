import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { AutoMovieHumanSkinDatum } from "../../../generation/AutoMovieHumanSkinDatum";
import { humanSkinDatumSkin } from "../../body-surface/skin-datum/humanSkinDatumSkin";
import { HUMAN_F1_DATUMS_SKIN } from "./HUMAN_F1_DATUMS_SKIN";

/**
 * A stored datum at a person: a declared skin datum (`SKIN`) on the scaled trunk wall at its own station, any other datum as given.
 *
 * @evidence contracts/development/implementation.md#principled-implementation A skin datum moves with the wall's ratio at its own station (`AutoMovieHumanSkinDatum.skin`); a bone datum moves only with the chain that already placed it.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One declared table and one skin map.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts The datum's kind is declared with its anatomical basis here, once, instead of a name branch at each consumer; no bone datum takes a tissue ratio.
 * @evidence contracts/development/implementation.md#efficient-algorithms Constant work.
 * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure map coordinates no shared work.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returns the given point or one new point.
 */
export function humanF1DatumsPoint(name: string, placed: AutoMovieVector3Tuple, wall: AutoMovieHumanSkinDatum.IWall): AutoMovieVector3Tuple {
  return HUMAN_F1_DATUMS_SKIN[name] === undefined
    ? placed
    : humanSkinDatumSkin(placed, wall);
}
