import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { IHumanStandSettle } from "./IHumanStandSettle";

export interface IStandKeys {
  supports: IHumanStandSettle["supports"];
  entry(): IAutoMovieMotionHumanPosture;
  settled(): IAutoMovieMotionHumanPosture;
}
