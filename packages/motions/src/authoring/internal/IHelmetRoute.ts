import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

export interface IHelmetRoute {
  model: IAutoMovieMotionHumanPropReader;
  seated: IAutoMovieRigidTransform;
  raised: IAutoMovieRigidTransform;
  brace: IAutoMovieAffordance;
  hold: IAutoMovieAffordance;
}
