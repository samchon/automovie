import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEnginePhysicalStanceDemand } from "../../physics/AutoMovieEnginePhysicalStanceDemand";

export interface IPhysicalStanceDemandOutline {
  foot: AutoMovieEnginePhysicalStanceDemand.IInputFoot;
  outline: IAutoMovieVector3[];
}
