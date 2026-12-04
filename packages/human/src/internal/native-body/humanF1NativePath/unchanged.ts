import type { IAutoMovieHumanConicLoft } from "@automovie/interface";
import { AutoMovieHumanMaterialPath } from "../../../generation/AutoMovieHumanMaterialPath";
import { AutoMovieHumanPathRuns } from "../../../generation/AutoMovieHumanPathRuns";

export function unchanged(prior: IAutoMovieHumanConicLoft.IFamily, placed: IAutoMovieHumanConicLoft.IFamily): boolean {
  return AutoMovieHumanMaterialPath.map(prior, placed) === AutoMovieHumanPathRuns.identity;
}
