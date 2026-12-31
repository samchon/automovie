import type { IAutoMovieModelDraw, IAutoMoviePartUse } from "@automovie/interface";

/** The occurrence replaces the definition's draw as a whole. */
export function partDraw(use: IAutoMoviePartUse): IAutoMovieModelDraw | undefined {
  return use.draw ?? (use.part?.type === "assembly" ? use.part.draw : undefined);
}
