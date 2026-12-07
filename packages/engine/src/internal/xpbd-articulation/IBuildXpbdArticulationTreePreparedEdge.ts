import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEngineXpbdArticulation } from "../../physics/AutoMovieEngineXpbdArticulation";
import type { AutoMovieEngineXpbdJoint } from "../../physics/AutoMovieEngineXpbdJoint";

export interface IBuildXpbdArticulationTreePreparedEdge {
  parent: number;
  child: number;
  joint: AutoMovieEngineXpbdJoint;
  readAxes: (origin: IAutoMovieVector3) => AutoMovieEngineXpbdArticulation.IAxis[];
}
