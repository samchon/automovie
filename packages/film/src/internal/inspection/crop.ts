import type {
  IAutoMovieCompilerFilm,
  IAutoMovieDeliveryCrop,
} from "@automovie/interface";

import { filmFinding } from "../diagnostics/filmFinding";
import { refuse } from "../diagnostics/refuse";

export function crop(
  input: IAutoMovieDeliveryCrop = { left: 0, top: 0, right: 1, bottom: 1 },
): ReturnType<IAutoMovieCompilerFilm["crop"]> {
  const left: number = inside(input.left);
  const top: number = inside(input.top);
  const right: number = inside(input.right);
  const bottom: number = inside(input.bottom);
  if (!(left < right && top < bottom))
    return refuse(
      "film.crop",
      "presentation",
      ["crop"],
      input,
      "A positive subrectangle of the unit picture",
      "The crop is inverted, empty or wholly outside the picture.",
      "Specify increasing horizontal and vertical coordinates.",
    );
  const cut: boolean = left !== input.left || top !== input.top ||
    right !== input.right || bottom !== input.bottom;
  return {
    success: true,
    value: {
      crop: { left, top, right, bottom },
      whole: left === 0 && top === 0 && right === 1 && bottom === 1,
    },
    ...(cut ? { warnings: [filmFinding("film.crop", "presentation", ["crop"], input,
      "A window inside the unit picture", "The crop reaches past the picture. It is cut to the picture.",
      "Keep every edge from zero to one.")] } : {}),
  };
}

/** The nearest place on the picture. */
function inside(edge: number): number {
  return Math.min(1, Math.max(0, edge));
}
