import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanLimbView } from "./IHumanLimbView";

/** One projection's world-frame alternatives share only the untouched input. */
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
  obstruction?: (mid: IAutoMovieVector3, end: IAutoMovieVector3) => number;
}
