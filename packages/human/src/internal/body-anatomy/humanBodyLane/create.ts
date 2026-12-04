import type { IAutoMovieHumanBodyLane } from "@automovie/interface";

import { realize } from "./realize";
import { define } from "./define";

export function create(
  input: IAutoMovieHumanBodyLane.IInput,
): IAutoMovieHumanBodyLane.IOutput {
  return realize(define(input));
}
