import type { IAutoMovieHumanHeadJet } from "@automovie/interface";

export function flat(value: number): IAutoMovieHumanHeadJet {
  return { value, slope: 0, curvature: 0 };
}
