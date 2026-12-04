import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
} from "@automovie/interface";

import type { IOverheadStops } from "../../internal/apparel/overhead/IOverheadStops";

interface ILoopCourse {
  path: IOverheadStops;
  lowering: number;
  side: AutoMovieHumanSide;
  other: AutoMovieHumanSide;
  hold: IAutoMovieAffordance;
  brace: IAutoMovieAffordance;
  bothHeld: boolean;
  seat: AutoMovieHumanoidBone;
}

export type { ILoopCourse as IHumanNeckLoopCourse };
