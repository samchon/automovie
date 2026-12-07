import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanFoot,
} from "@automovie/interface";

import type { IHumanGuardSwing } from "./IHumanGuardSwing";

/** One foot's swing and planted intervals in the guarded step. */
export interface IHumanGuardFoot {
  side: AutoMovieHumanSide;
  leaves: IAutoMovieMotionHumanEntryState.IFoot;
  lands: IAutoMovieMotionHumanFoot.IPlacement;
  step?: IHumanGuardSwing;
}
