import type { AutoMovieVector3Tuple, IAutoMovieLoftSectionFrame, IAutoMovieViewAxisJet } from "@automovie/interface";

export function fixed(
  value: IAutoMovieLoftSectionFrame,
  first: AutoMovieVector3Tuple,
  second: AutoMovieVector3Tuple,
): IAutoMovieViewAxisJet.IJet {
  return {
    value,
    first: { origin: [...first], u: [0, 0, 0], v: [0, 0, 0] },
    second: { origin: [...second], u: [0, 0, 0], v: [0, 0, 0] },
  };
}
