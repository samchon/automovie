import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { AutoMovieHumanSkinDatum } from "../../../generation/body/surface/AutoMovieHumanSkinDatum";
import { humanSkinDatumSkin } from "../../body-surface/skin-datum/humanSkinDatumSkin";

/**
 * Transport an anatomical datum according to its declared anatomical class:
 * skin datums listed in `skinRegistry` move with the tissue-scaled wall at
 * their own station, whereas bone datums remain fixed at their skeletal
 * placement (`Derived`).
 */
export function mapHumanSkinOrBoneDatum(
  name: string,
  placed: AutoMovieVector3Tuple,
  wall: AutoMovieHumanSkinDatum.IWall,
  skinRegistry: Readonly<Record<string, string>>,
): AutoMovieVector3Tuple {
  return skinRegistry[name] === undefined
    ? placed
    : humanSkinDatumSkin(placed, wall);
}
