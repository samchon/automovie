import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEnginePhysicalStanceDemand } from "../../physics/AutoMovieEnginePhysicalStanceDemand";

export interface IPhysicalStanceDemandBearingItem {
  limb: AutoMovieEnginePhysicalStanceDemand.IInputFoot;
  points: IAutoMovieVector3[];
}
