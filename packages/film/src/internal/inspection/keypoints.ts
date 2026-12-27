import type {
  IAutoMovieCompilerFilm,
  IAutoMovieDeliveryCrop,
  IAutoMovieFilmView,
} from "@automovie/interface";

import { stagedKeypoints } from "./stagedKeypoints";

/** Project every link of one body of the view, under its own id. */
export function keypoints(
  view: IAutoMovieFilmView, performer: string, window?: IAutoMovieDeliveryCrop,
): ReturnType<IAutoMovieCompilerFilm["keypoints"]> {
  return stagedKeypoints(
    view,
    view.staged.motion,
    view.staged.sample,
    performer,
    window,
  );
}
