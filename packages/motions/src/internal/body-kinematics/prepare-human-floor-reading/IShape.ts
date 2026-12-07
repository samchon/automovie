import type { AutoMovieEnginePhysics } from "@automovie/engine";
import type { IAutoMoviePhysicalShape } from "@automovie/interface";

import type { prepareCandidates } from "./prepareCandidates";

export interface IShape {
  index: number;
  sphere: boolean;
  transform: IAutoMoviePhysicalShape["transform"];
  bounds: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeBoundsFromFrame>;
  candidates: ReturnType<typeof prepareCandidates> | undefined;
}
