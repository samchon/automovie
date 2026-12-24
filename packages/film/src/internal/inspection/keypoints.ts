import type {
  IAutoMovieCompilerFilm,
  IAutoMovieDeliveryCrop,
  IAutoMovieFilmView,
} from "@automovie/interface";

import { refuse } from "../diagnostics/refuse";
import { stagedKeypoints } from "./stagedKeypoints";

/** Project every link of one body of the view, under its own id. */
export function keypoints(
  view: IAutoMovieFilmView, performer: string, window?: IAutoMovieDeliveryCrop,
): ReturnType<IAutoMovieCompilerFilm["keypoints"]> {
  return view.staged
    ? stagedKeypoints(view, view.staged.motion, view.staged.sample, performer, window)
    : refuse("film.keypoints", "framing", ["performer"], performer, "A view of a staged scene",
        "The view holds no body.", "Read the view of a shot whose scene names a staging.");
}
