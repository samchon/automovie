import type { IAutoMovieHumanCanonicalBody, IAutoMoviePose } from "@automovie/interface";

import { placer } from "./placer";

export function place(
  body: IAutoMovieHumanCanonicalBody.IBody,
  pose: IAutoMoviePose,
): IAutoMovieHumanCanonicalBody.IPlacement[] {
  return placer(body)(pose);
}
