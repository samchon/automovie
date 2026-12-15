import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieCorePhysicalStanceDemand } from "../../physics/dynamics/AutoMovieCorePhysicalStanceDemand";

export interface IPhysicalStanceDemandOutline {
  foot: AutoMovieCorePhysicalStanceDemand.IInputFoot;
  outline: IAutoMovieVector3[];
}
