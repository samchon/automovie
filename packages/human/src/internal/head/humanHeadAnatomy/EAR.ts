import type { IAutoMovieHumanEar } from "@automovie/interface";

export const EAR: Readonly<
  Record<keyof IAutoMovieHumanEar, readonly [number, number]>
> = {
  length: [64.5, 67.0],
  breadth: [27.4, 29.05],
  protrusion: [17.3, 19.5],
};
