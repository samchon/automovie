import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieCoreXpbdArticulation } from "../../physics/AutoMovieCoreXpbdArticulation";
import type { AutoMovieCoreXpbdJoint } from "../../physics/AutoMovieCoreXpbdJoint";

export interface IBuildXpbdArticulationTreePreparedEdge {
  parent: number;
  child: number;
  joint: AutoMovieCoreXpbdJoint;
  readAxes: (origin: IAutoMovieVector3) => AutoMovieCoreXpbdArticulation.IAxis[];
}
