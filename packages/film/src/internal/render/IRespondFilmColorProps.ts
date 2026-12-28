import type { IAutoMovieFilmOptics } from "@automovie/interface";

/** Inputs for evaluating one pixel through the film camera response pipeline. */
export interface IRespondFilmColorProps {
  /** Linear scene value, nits per channel. */
  color: readonly [number, number, number];

  /** The film's optics at the drawn second. */
  optics: IAutoMovieFilmOptics;
}
