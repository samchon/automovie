import type { IAutoMovieHumanF1, IAutoMovieHumanSegmentFrame } from "@automovie/interface";

export function frame(
  placed: IAutoMovieHumanF1.IAssembly,
): IAutoMovieHumanSegmentFrame {
  const eye: IAutoMovieHumanSegmentFrame | undefined = placed.frames.get("eye");
  if (eye === undefined)
    throw new Error("F1 needs its eye frame for the orbital construction");
  return eye;
}
