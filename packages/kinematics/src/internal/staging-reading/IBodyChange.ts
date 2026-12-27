import type { IAutoMovieResolvedStatement } from "@automovie/interface";

/** An end has no frame. A begin has the first frame named for it in that change. */
export interface IBodyChange {
  readonly moment: number;
  readonly frame?: IAutoMovieResolvedStatement["frames"][number];
}
