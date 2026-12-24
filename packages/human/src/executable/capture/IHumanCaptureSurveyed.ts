import type { IAutoMovieHumanPreparedSkin } from "@automovie/interface";

import type { prepareHumanCapturePoses } from "./prepareHumanCapturePoses";

/** The person whose pictures a survey lists. */
export interface IHumanCaptureSurveyed {
  readonly prepared: IAutoMovieHumanPreparedSkin;

  /** Gives the person's own pose by its name or its stance. */
  readonly pose: ReturnType<typeof prepareHumanCapturePoses>;
}
