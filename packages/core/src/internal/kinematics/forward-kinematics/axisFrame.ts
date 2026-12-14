import type { IAutoMovieAxisFrame } from "@automovie/interface";

export function axisFrame(input: IAutoMovieAxisFrame): IAutoMovieAxisFrame {
  return { sign: input.sign, neutral: input.neutral };
}
