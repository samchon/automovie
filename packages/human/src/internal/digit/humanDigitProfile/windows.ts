import type { IAutoMovieHumanDigitCrease, IAutoMovieHumanDigitProfile, IAutoMovieHumanNailPlate } from "@automovie/interface";
import { AutoMovieHumanDigitCrease } from "../../../generation/AutoMovieHumanDigitCrease";
import { AutoMovieHumanNailFold } from "../../../generation/AutoMovieHumanNailFold";

import { creasesOf } from "./creasesOf";
import { plateOf } from "./plateOf";

export function windows(
  input: IAutoMovieHumanDigitProfile.IInput,
): IAutoMovieHumanDigitProfile.IWindow[] {
  const plate: IAutoMovieHumanNailPlate.ISize = plateOf(input);
  const plateRoot: number = input.cap - plate.length;

  return [
    ...creasesOf(input).map(
      (
        c: IAutoMovieHumanDigitCrease.IInput,
      ): IAutoMovieHumanDigitProfile.IWindow => ({
        at: c.at,
        half: AutoMovieHumanDigitCrease.WIDTH_SHARE * c.radius,
      }),
    ),
    {
      at: plateRoot - AutoMovieHumanNailFold.BAND / 2,
      half: AutoMovieHumanNailFold.BAND / 2,
    },
    { at: plateRoot + plate.length / 2, half: plate.length / 2 },
  ];
}
