import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieCoreXpbdArticulation } from "../../physics/solver/AutoMovieCoreXpbdArticulation";
import type { AutoMovieCoreXpbdJoint } from "../../physics/solver/AutoMovieCoreXpbdJoint";

export interface IBuildXpbdArticulationTreePreparedEdge {
  parent: number;
  child: number;
  joint: AutoMovieCoreXpbdJoint;
  readAxes: (
    origin: IAutoMovieVector3,
  ) => AutoMovieCoreXpbdArticulation.IAxis[];
}
