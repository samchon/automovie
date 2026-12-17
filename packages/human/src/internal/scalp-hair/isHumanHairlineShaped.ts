import type { AutoMovieHumanHairline } from "@automovie/interface";

/** Report whether a hairline has a sourced boundary. */
export function isHumanHairlineShaped(
  hairline: AutoMovieHumanHairline,
): hairline is "bellShaped" | "mShaped" | "round" {
  return hairline === "round" ||
    hairline === "mShaped" ||
    hairline === "bellShaped";
}
