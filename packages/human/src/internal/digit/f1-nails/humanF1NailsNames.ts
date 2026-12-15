import type { AutoMovieHumanF1Nails } from "../../../generation/f1/AutoMovieHumanF1Nails";
import { humanNailNames } from "../../limbs/nails/humanNailNames";

/** The plate's and the bed's names for a digit. */
export function humanF1NailsNames(digit: string): INamesResult {
  const names: { readonly plate: string; readonly bed: string } =
    humanNailNames(digit);
  return { plate: names.plate, bed: names.bed };
}

type INamesResult = AutoMovieHumanF1Nails.INamesResult;
