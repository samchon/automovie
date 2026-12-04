import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

export interface IOverHeadRoute {
  entry: IAutoMovieRigidTransform;
  lifted: IAutoMovieRigidTransform;
  placed: IAutoMovieRigidTransform;
  side: AutoMovieHumanSide;
  other: AutoMovieHumanSide;
  hold: IAutoMovieAffordance;
  brace: IAutoMovieAffordance;
  bothHeld: boolean;
}
