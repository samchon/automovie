import type {
  IAutoMovieConstructionRealization,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import type { AutoMovieHumanPreparedSkin } from "../../skeleton/skin/AutoMovieHumanPreparedSkin";

/** The realized inputs an in-page preparation fallback constructs once. */
export interface IHumanCaptureSkinFallback {
  mesh: IAutoMovieConstructionRealization.IMesh;
  frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>;
  options: AutoMovieHumanPreparedSkin.IPrepareOptions;
}
