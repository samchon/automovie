import type {
  IAutoMovieIrradianceProbe,
  IAutoMovieProjectIrradianceProbe,
} from "@automovie/interface";

import { prepareIrradianceProjection } from "./prepareIrradianceProjection";

/** Stream each weighted basis directly into this cube's RGB sums. */
export function projectIrradianceProbe(
  { size, faces }: IAutoMovieProjectIrradianceProbe.IProps,
): IAutoMovieIrradianceProbe {
  return prepareIrradianceProjection(size, faces, false)(faces);
}
