import type {
  IAutoMovieMixFilmSound,
  IAutoMovieRenderedProductionSound,
} from "@automovie/interface";

/** The mastered soundtrack before it is stored in a file. */
export interface IMixedFilm
  extends
    Pick<IAutoMovieMixFilmSound.IResult, "plan" | "analysis" | "loudness" | "lines">,
    Pick<IAutoMovieRenderedProductionSound, "pcm"> {}
