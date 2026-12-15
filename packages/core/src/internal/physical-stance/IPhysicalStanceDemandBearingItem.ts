import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieCorePhysicalStanceDemand } from "../../physics/dynamics/AutoMovieCorePhysicalStanceDemand";

export interface IPhysicalStanceDemandBearingItem {
  limb: AutoMovieCorePhysicalStanceDemand.IInputFoot;
  points: IAutoMovieVector3[];
}
