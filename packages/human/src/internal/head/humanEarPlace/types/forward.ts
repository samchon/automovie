import type { IAutoMovieHumanEarPlace, IAutoMovieHumanHeadIdentity } from "@automovie/interface";

import { FORWARD } from "../FORWARD";

export function forward(
  head: IAutoMovieHumanHeadIdentity,
): IAutoMovieHumanEarPlace.IForwardResult {
  return {
    front: FORWARD.front * head.length,
    centre: FORWARD.centre * head.length,
  };
}
