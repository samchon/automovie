import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { AutoMovieHumanSkinDatum } from "../../../generation/AutoMovieHumanSkinDatum";

import { SKIN } from "./SKIN";

export function point(name: string, placed: AutoMovieVector3Tuple, wall: AutoMovieHumanSkinDatum.IWall): AutoMovieVector3Tuple {
  return SKIN[name] === undefined
    ? placed
    : AutoMovieHumanSkinDatum.skin(placed, wall);
}
