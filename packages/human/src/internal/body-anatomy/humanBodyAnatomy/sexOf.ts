import type { AutoMovieHumanSex, IAutoMovieHumanParameters } from "@automovie/interface";

export function sexOf(params: IAutoMovieHumanParameters): AutoMovieHumanSex {
  return params.body.anatomy.sex ?? "female";
}
