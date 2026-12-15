import type {
  IAutoMovieHumanEar,
  IAutoMovieHumanHeadComposer,
  IAutoMovieHumanPair,
} from "@automovie/interface";

import { humanHeadOriginalSourcesCreate } from "../head-original-sources/humanHeadOriginalSourcesCreate";

/**
 * Author actual regional originals and collect every Dome before lofting.
 */
export function humanHeadComposerDefine(
  base: IAutoMovieHumanHeadComposer.IBase,
  ears: IAutoMovieHumanPair<IAutoMovieHumanEar>,
  places?: IAutoMovieHumanHeadComposer.IPlaces,
): IAutoMovieHumanHeadComposer.IDefinition {
  return humanHeadOriginalSourcesCreate(
    base,
    ears,
    places,
  ).request();
}
