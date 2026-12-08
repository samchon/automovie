import type { AutoMovieHumanF1Nails } from "../../../generation/AutoMovieHumanF1Nails";

/** The plate's and the bed's names for a digit. */
export function humanF1NailsNames(digit: string): INamesResult {
  return { plate: "nail." + digit, bed: "nailbed." + digit };
}

type INamesResult = AutoMovieHumanF1Nails.INamesResult;
