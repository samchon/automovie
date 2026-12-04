import type { IAutoMovieHumanParameters, IAutoMovieHumanSkeleton } from "@automovie/interface";

import { prepare } from "./prepare";

export function generate(
  params: IAutoMovieHumanParameters,
  clamp: boolean = true,
): IAutoMovieHumanSkeleton.IOutput {
  return prepare(params)(params.pose ?? {}, clamp);
}
