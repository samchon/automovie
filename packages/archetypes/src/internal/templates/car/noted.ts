import type { IAutoMovieModelSource } from "@automovie/interface";

export const noted = (source: IAutoMovieModelSource, reads: string): IAutoMovieModelSource =>
  source.type === "web" ? { ...source, reads } : source;
