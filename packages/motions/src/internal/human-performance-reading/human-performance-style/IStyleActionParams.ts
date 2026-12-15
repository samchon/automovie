import type {
  IAutoMovieMotionHumanActionParams,
  IAutoMovieMotionHumanHeadTilt,
  IAutoMovieMotionHumanHeader,
  IAutoMovieMotionHumanLieOnSurface,
  IAutoMovieMotionHumanLogRoll,
  IAutoMovieMotionHumanRitual,
  IAutoMovieMotionHumanTurnOver,
} from "@automovie/interface";

import type {
  AutoMovieMotionHumanApparatus,
  AutoMovieMotionHumanWorkout,
} from "../../../templates/activity/exercise";
import type { AutoMovieMotionHumanCourt } from "../../../templates/activity/sport";

/** Include shipped templates played directly by name alongside chain actions. */
export interface IStyleActionParams extends IAutoMovieMotionHumanActionParams {
  headTilt: IAutoMovieMotionHumanHeadTilt;
  header: IAutoMovieMotionHumanHeader.IParams;
  lieOnSurface: IAutoMovieMotionHumanLieOnSurface;
  logRoll: IAutoMovieMotionHumanLogRoll;
  turnOver: IAutoMovieMotionHumanTurnOver;
  genuflect: IAutoMovieMotionHumanRitual.IGenuflect;
  workout: Parameters<typeof AutoMovieMotionHumanWorkout.workout>[0]["params"];
  monkeyTraverse: AutoMovieMotionHumanApparatus.IMonkeyTraverse;
  chestPass: AutoMovieMotionHumanCourt.IChestPass;
}
