import type { IAutoMovieHumanConicLoft, IAutoMovieHumanF1Nails, IAutoMovieHumanSegmentFrame } from "@automovie/interface";

import { create } from "./create";

export function all(families: readonly IAutoMovieHumanConicLoft.IFamily[], frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>): IAutoMovieHumanF1Nails.IMade[] {
  return families.map(
    (family: IAutoMovieHumanConicLoft.IFamily): IAutoMovieHumanF1Nails.IMade =>
      create(family, frames),
  );
}
