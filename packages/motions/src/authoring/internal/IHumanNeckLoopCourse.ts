import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
} from "@automovie/interface";

import { placeOverHeadPath } from "../../dressing/internal/placeOverHeadPath";

interface ILoopCourse {
  path: placeOverHeadPath.IStops;
  lowering: number;
  side: AutoMovieHumanSide;
  other: AutoMovieHumanSide;
  hold: IAutoMovieAffordance;
  brace: IAutoMovieAffordance;
  bothHeld: boolean;
  seat: AutoMovieHumanoidBone;
}

export type { ILoopCourse as IHumanNeckLoopCourse };
