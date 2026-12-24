import type {
  IAutoMovieCompilerFilm,
  IAutoMovieDeliveryCrop,
} from "@automovie/interface";

import { refuse } from "../diagnostics/refuse";

export function crop(
  input?: IAutoMovieDeliveryCrop,
): ReturnType<IAutoMovieCompilerFilm["crop"]> {
  const { left, top, right, bottom } = input ??
    { left: 0, top: 0, right: 1, bottom: 1 };
  if (
    left >= 0 &&
    left < right &&
    right <= 1 &&
    top >= 0 &&
    top < bottom &&
    bottom <= 1
  )
    return {
      success: true,
      value: {
        crop: { left, top, right, bottom },
        whole: left === 0 && top === 0 && right === 1 && bottom === 1,
      },
    };
  return refuse(
    "film.crop",
    "presentation",
    ["crop"],
    input,
    "A positive subrectangle of the unit picture",
    "Crop edges are inverted, empty or out of range.",
    "Specify increasing horizontal and vertical coordinates.",
  );
}
