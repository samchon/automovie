import type { IAutoMovieMotionHumanVerdicts } from "@automovie/interface";
import type { IAutoMovieRenderFilm } from "@automovie/render";

import { starter } from "./starter";

/** The films registered under their screenplay film names. */
export const films: Readonly<
  Record<string, IAutoMovieRenderFilm<IAutoMovieMotionHumanVerdicts.ISource>>
> = { starter };
