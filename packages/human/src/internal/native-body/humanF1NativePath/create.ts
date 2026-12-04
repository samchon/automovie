import type { IAutoMovieHumanConicLoft, IAutoMovieViewAxis } from "@automovie/interface";
import { AutoMovieHumanConicLoft } from "../../../generation/AutoMovieHumanConicLoft";
import { AutoMovieHumanMaterialPath } from "../../../generation/AutoMovieHumanMaterialPath";

export function create(prior: IAutoMovieHumanConicLoft.IFamily, placed: IAutoMovieHumanConicLoft.IFamily, hold?: AutoMovieHumanMaterialPath.IHold): IAutoMovieViewAxis.IAxis {
  return AutoMovieHumanMaterialPath.create(
    AutoMovieHumanConicLoft.axis(placed),
    AutoMovieHumanMaterialPath.map(prior, placed, hold),
  );
}
