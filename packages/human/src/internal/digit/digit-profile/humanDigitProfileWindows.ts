import type {
  IAutoMovieHumanDigitCrease,
  IAutoMovieHumanDigitProfile,
  IAutoMovieHumanNailPlate,
} from "@automovie/interface";

import { HUMAN_DIGIT_CREASE_WIDTH_SHARE } from "../digit-crease/HUMAN_DIGIT_CREASE_WIDTH_SHARE";
import { HUMAN_NAIL_FOLD_BAND } from "../nail-fold/HUMAN_NAIL_FOLD_BAND";
import { humanDigitProfileCreasesOf } from "./humanDigitProfileCreasesOf";
import { humanDigitProfilePlateOf } from "./humanDigitProfilePlateOf";

/**
 * The windows of the profile's reliefs narrower than a joint's turn, which
 * the digit's stations must resolve (`AutoMovieHumanDigitStations`): the
 * palmar creases, the proximal nail fold's band behind the plate's root and
 * the plate's apex window over its length.
 *
 * @param input The digit's base and loci.
 */
export function humanDigitProfileWindows(
  input: IAutoMovieHumanDigitProfile.IInput,
): IAutoMovieHumanDigitProfile.IWindow[] {
  const plate: IAutoMovieHumanNailPlate.ISize = humanDigitProfilePlateOf(input);
  const plateRoot: number = input.cap - plate.length;

  return [
    ...humanDigitProfileCreasesOf(input).map(
      (
        c: IAutoMovieHumanDigitCrease.IInput,
      ): IAutoMovieHumanDigitProfile.IWindow => ({
        at: c.at,
        half: HUMAN_DIGIT_CREASE_WIDTH_SHARE * c.radius,
      }),
    ),
    {
      at: plateRoot - HUMAN_NAIL_FOLD_BAND / 2,
      half: HUMAN_NAIL_FOLD_BAND / 2,
    },
    { at: plateRoot + plate.length / 2, half: plate.length / 2 },
  ];
}
