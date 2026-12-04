import type { IAutoMovieHumanEar, IAutoMovieHumanHeadComposer, IAutoMovieHumanPair } from "@automovie/interface";
import { AutoMovieHumanHeadOriginalSources } from "../../../generation/AutoMovieHumanHeadOriginalSources";

export function define(
  base: IAutoMovieHumanHeadComposer.IBase,
  ears: IAutoMovieHumanPair<IAutoMovieHumanEar>,
  places?: IAutoMovieHumanHeadComposer.IPlaces,
): IAutoMovieHumanHeadComposer.IDefinition {
  return AutoMovieHumanHeadOriginalSources.create(
    base,
    ears,
    places,
  ).request();
}
