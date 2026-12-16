import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanLimbView } from "./IHumanLimbView";

/** World-frame alternatives on one owned, unchanged pose share only source geometry. */
export interface IHumanLimbTrials {
  source?: ISource;
}

/** The posed geometry and its distance reader, never a candidate's result. */
interface ISource {
  body: IAutoMovieMotionHumanBody;
  limb: AutoMovieHumanLimb;
  pose: IAutoMoviePose;
  placed: readonly AutoMovieHumanSide[];
  goal: IAutoMovieHumanLimbGoal;
  rival: IAutoMovieVector3 | undefined;
  view: IHumanLimbView;
  image: IAutoMoviePose;
  others: readonly AutoMovieHumanSide[];
  authored?: IAutoMovieResolvedBones;
  /** The placed trunk and legs do not depend on the elbow hint. */
  trunk?: IAutoMovieMotionHumanColliders.IPlaced[];
  obstruction?: (mid: IAutoMovieVector3, end: IAutoMovieVector3) => number;
}
