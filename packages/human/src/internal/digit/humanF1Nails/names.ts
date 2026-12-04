import type { AutoMovieHumanF1Nails } from "../../../generation/AutoMovieHumanF1Nails";

export function names(digit: string): INamesResult {
  return { plate: "nail." + digit, bed: "nailbed." + digit };
}

type INamesResult = AutoMovieHumanF1Nails.INamesResult;
