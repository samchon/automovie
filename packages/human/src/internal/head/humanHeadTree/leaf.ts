import type { IAutoMovieConstructionSource, IAutoMovieViewPart } from "@automovie/interface";

export function leaf(part: IAutoMovieViewPart): IAutoMovieConstructionSource {
  return { type: "source", name: part.name, source: part.name };
}
