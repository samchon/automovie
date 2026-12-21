import {
  type AutoMovieRenderDrawSubjects,
  AutoMovieRenderFilm,
} from "@automovie/render";

import { films } from "./composition/films";

/** Expose the same films to inspection and capture. Each mount owns its playback. */
export const subjects: AutoMovieRenderDrawSubjects =
  AutoMovieRenderFilm.subjects(films);
